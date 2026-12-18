import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import { AppDataSource } from './data-source';
import { parseBpasDump } from './bpas-parser';

interface CliOptions {
  filePath: string;
  dryRun: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  let filePath = '';
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--file' && i + 1 < argv.length) {
      filePath = argv[++i];
    } else if (arg.startsWith('--file=')) {
      filePath = arg.slice('--file='.length);
    }
  }

  if (!filePath) {
    throw new Error(
      'Missing required --file argument.\nUsage: npm run import:bpas -- --file "path/to/db-backup.txt" [--dry-run]',
    );
  }

  return { filePath: path.resolve(filePath), dryRun };
}

async function run() {
  const { filePath, dryRun } = parseArgs(process.argv.slice(2));

  if (!fs.existsSync(filePath)) {
    throw new Error(`Backup file not found: ${filePath}`);
  }

  console.log(`Reading BPAS backup: ${filePath}`);
  const sqlContent = fs.readFileSync(filePath, 'utf8');
  const bundle = parseBpasDump(sqlContent);

  const totalSaleLines = bundle.sales.reduce((sum, s) => sum + s.items.length, 0);
  console.log('--- Parsed BPAS Summary ---');
  console.log(`  Units:      ${bundle.units.length}`);
  console.log(`  Categories: ${bundle.categories.length}`);
  console.log(`  Products:   ${bundle.products.length}`);
  console.log(`  Sales:      ${bundle.sales.length}`);
  console.log(`  Sale Lines: ${totalSaleLines}`);
  console.log(`  Warnings:   ${bundle.warnings.length}`);

  if (bundle.warnings.length > 0) {
    console.log('--- Warnings (first 10) ---');
    for (const w of bundle.warnings.slice(0, 10)) {
      console.log(`  - ${w}`);
    }
  }

  if (dryRun) {
    console.log('\n[DRY RUN] Parse and transformation succeeded. No database changes were made.');
    return;
  }

  await AppDataSource.initialize();
  const queryRunner = AppDataSource.createQueryRunner();
  await queryRunner.connect();
  await queryRunner.startTransaction();

  try {
    // 1. Upsert Units (first pass without base_unit_id, second pass links base_unit_id)
    const unitIdByLegacyId = new Map<number, number>();
    for (const u of bundle.units) {
      const rows = await queryRunner.query(
        `
        INSERT INTO "units" ("code", "name", "conversion_factor", "is_active")
        VALUES ($1, $2, $3, true)
        ON CONFLICT ("code") DO UPDATE
          SET "name" = EXCLUDED."name",
              "conversion_factor" = EXCLUDED."conversion_factor"
        RETURNING "id"
        `,
        [u.code, u.name, u.conversionFactor],
      );
      unitIdByLegacyId.set(u.legacyId, Number(rows[0].id));
    }

    for (const u of bundle.units) {
      if (u.baseUnitLegacyId && unitIdByLegacyId.has(u.baseUnitLegacyId)) {
        const id = unitIdByLegacyId.get(u.legacyId)!;
        const baseId = unitIdByLegacyId.get(u.baseUnitLegacyId)!;
        if (id !== baseId) {
          await queryRunner.query(`UPDATE "units" SET "base_unit_id" = $1 WHERE "id" = $2`, [
            baseId,
            id,
          ]);
        }
      }
    }

    // 2. Upsert Categories (first pass without parent_id, second pass links parent_id)
    const categoryIdByLegacyId = new Map<number, number>();
    for (const c of bundle.categories) {
      const rows = await queryRunner.query(
        `
        INSERT INTO "categories" ("code", "name", "status", "is_active")
        VALUES ($1, $2, $3, $4)
        ON CONFLICT ("code") DO UPDATE
          SET "name" = EXCLUDED."name",
              "status" = EXCLUDED."status",
              "is_active" = EXCLUDED."is_active"
        RETURNING "id"
        `,
        [c.code, c.name, c.status, c.isActive],
      );
      categoryIdByLegacyId.set(c.legacyId, Number(rows[0].id));
    }

    for (const c of bundle.categories) {
      if (c.parentLegacyId && categoryIdByLegacyId.has(c.parentLegacyId)) {
        const id = categoryIdByLegacyId.get(c.legacyId)!;
        const parentId = categoryIdByLegacyId.get(c.parentLegacyId)!;
        if (id !== parentId) {
          await queryRunner.query(`UPDATE "categories" SET "parent_id" = $1 WHERE "id" = $2`, [
            parentId,
            id,
          ]);
        }
      }
    }

    // 3. Upsert Products (with warehouse stock)
    const productIdByLegacyId = new Map<number, number>();
    const productIdByCode = new Map<string, number>();

    for (const p of bundle.products) {
      const purchaseUnitId = p.purchaseUnitLegacyId
        ? (unitIdByLegacyId.get(p.purchaseUnitLegacyId) ?? null)
        : null;
      const saleUnitId = p.saleUnitLegacyId
        ? (unitIdByLegacyId.get(p.saleUnitLegacyId) ?? null)
        : null;
      const categoryId = p.categoryLegacyId
        ? (categoryIdByLegacyId.get(p.categoryLegacyId) ?? null)
        : null;

      const rows = await queryRunner.query(
        `
        INSERT INTO "products" (
          "code", "name", "price", "cost", "unit",
          "purchase_unit_id", "sale_unit_id", "category_id",
          "image", "is_service", "stock", "alert_quantity", "is_active"
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        ON CONFLICT ("code") DO UPDATE
          SET "name" = EXCLUDED."name",
              "price" = EXCLUDED."price",
              "cost" = EXCLUDED."cost",
              "unit" = EXCLUDED."unit",
              "purchase_unit_id" = EXCLUDED."purchase_unit_id",
              "sale_unit_id" = EXCLUDED."sale_unit_id",
              "category_id" = EXCLUDED."category_id",
              "is_service" = EXCLUDED."is_service",
              "stock" = EXCLUDED."stock",
              "alert_quantity" = EXCLUDED."alert_quantity",
              "is_active" = EXCLUDED."is_active"
        RETURNING "id"
        `,
        [
          p.code,
          p.name,
          p.price,
          p.cost,
          p.unitCode,
          purchaseUnitId,
          saleUnitId,
          categoryId,
          p.image,
          p.isService,
          p.stock,
          p.alertQuantity,
          p.isActive,
        ],
      );
      const pgId = Number(rows[0].id);
      productIdByLegacyId.set(p.legacyId, pgId);
      productIdByCode.set(p.code.toLowerCase(), pgId);
    }

    // 4. Import Historical Sales (idempotent by reference_no)
    let insertedSales = 0;
    let skippedSales = 0;
    let insertedLines = 0;

    for (const s of bundle.sales) {
      const existing = await queryRunner.query(
        `SELECT "id" FROM "sales" WHERE "reference_no" = $1`,
        [s.referenceNo],
      );
      if (existing.length > 0) {
        skippedSales++;
        continue;
      }

      const saleRows = await queryRunner.query(
        `
        INSERT INTO "sales" (
          "reference_no", "order_type", "subtotal", "item_discounts",
          "global_discount", "global_discount_type", "total",
          "exchange_rate", "total_khr", "amount_paid", "additional_payment_usd",
          "sale_status", "invoice_status", "fulfillment_status", "payment_status",
          "payment_method", "customer_name", "customer_phone",
          "cashier_name", "created_at"
        )
        VALUES (
          $1, 'direct', $2, $3,
          $4, $5, $6,
          $7, $8, $9, $9,
          $10, $11, 'completed', $12,
          $13, $14, $15,
          $16, $17
        )
        RETURNING "id"
        `,
        [
          s.referenceNo,
          s.subtotal,
          s.itemDiscounts,
          s.globalDiscount,
          s.globalDiscountType,
          s.total,
          s.exchangeRate,
          s.totalKHR,
          s.amountPaid,
          s.saleStatus,
          s.invoiceStatus,
          s.paymentStatus,
          s.paymentMethod,
          s.customerName,
          s.customerPhone,
          s.cashierName,
          s.createdAt,
        ],
      );
      const pgSaleId = Number(saleRows[0].id);
      insertedSales++;

      for (const line of s.items) {
        let pgProductId =
          productIdByLegacyId.get(line.legacyProductId) ??
          productIdByCode.get(line.productCode.toLowerCase());

        // If a historical sale references a product deleted from bpas_products, create an archived record
        if (!pgProductId) {
          const archivedRows = await queryRunner.query(
            `
            INSERT INTO "products" ("code", "name", "price", "cost", "unit", "stock", "is_active")
            VALUES ($1, $2, $3, $4, $5, 0, false)
            ON CONFLICT ("code") DO UPDATE SET "name" = EXCLUDED."name"
            RETURNING "id"
            `,
            [line.productCode, line.name, line.price, line.cost, line.unit],
          );
          pgProductId = Number(archivedRows[0].id);
          productIdByCode.set(line.productCode.toLowerCase(), pgProductId);
        }

        await queryRunner.query(
          `
          INSERT INTO "sale_lines" (
            "sale_id", "product_id", "product_code", "name", "unit",
            "cost", "price", "quantity", "discount", "discount_type",
            "line_discount_amount", "order_discount_allocated", "net_line_total",
            "is_service"
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 0, $12, $13)
          `,
          [
            pgSaleId,
            pgProductId,
            line.productCode,
            line.name,
            line.unit,
            line.cost,
            line.price,
            line.quantity,
            line.discount,
            line.discountType,
            line.lineDiscountAmount,
            line.netLineTotal,
            line.isService,
          ],
        );
        insertedLines++;
      }
    }

    await queryRunner.commitTransaction();

    console.log('\n--- PostgreSQL Import Complete ---');
    console.log(`  Units upserted:      ${bundle.units.length}`);
    console.log(`  Categories upserted: ${bundle.categories.length}`);
    console.log(`  Products upserted:   ${bundle.products.length}`);
    console.log(`  Sales inserted:      ${insertedSales} (skipped existing: ${skippedSales})`);
    console.log(`  Sale lines inserted: ${insertedLines}`);
  } catch (err) {
    await queryRunner.rollbackTransaction();
    throw err;
  } finally {
    await queryRunner.release();
    await AppDataSource.destroy();
  }
}

run().catch((err) => {
  console.error('BPAS import failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
