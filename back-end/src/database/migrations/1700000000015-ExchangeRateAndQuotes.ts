import { MigrationInterface, QueryRunner } from 'typeorm';

export class ExchangeRateAndQuotes1700000000015 implements MigrationInterface {
  name = 'ExchangeRateAndQuotes1700000000015';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "exchange_rate_settings" (
        "id" integer PRIMARY KEY DEFAULT 1,
        "mode" varchar(16) NOT NULL DEFAULT 'manual',
        "manual_rate" numeric(10, 2) NOT NULL DEFAULT 4100,
        "nbc_rate" numeric(10, 2) NULL,
        "nbc_source_date" varchar(32) NULL,
        "nbc_synced_at" timestamptz NULL,
        "updated_by" varchar(120) NULL,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "chk_exchange_rate_singleton" CHECK ("id" = 1),
        CONSTRAINT "chk_exchange_rate_mode" CHECK ("mode" IN ('manual', 'nbc'))
      )
    `);

    await queryRunner.query(`
      INSERT INTO "exchange_rate_settings" ("id", "mode", "manual_rate")
      VALUES (1, 'manual', 4100)
      ON CONFLICT ("id") DO NOTHING
    `);

    await queryRunner.query(`
      CREATE SEQUENCE IF NOT EXISTS "quote_reference_seq" START WITH 1 INCREMENT BY 1
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "quotes" (
        "id" SERIAL PRIMARY KEY,
        "reference_no" varchar(32) NOT NULL UNIQUE,
        "status" varchar(20) NOT NULL DEFAULT 'DRAFT',
        "customer_name" varchar(160) NOT NULL DEFAULT 'Walk-in Client',
        "customer_phone" varchar(64) NOT NULL DEFAULT '',
        "customer_address" varchar(255) NOT NULL DEFAULT '',
        "valid_until" varchar(20) NULL,
        "notes" text NOT NULL DEFAULT '',
        "exchange_rate" numeric(10, 2) NOT NULL DEFAULT 4100,
        "subtotal" numeric(12, 2) NOT NULL DEFAULT 0,
        "item_discounts" numeric(12, 2) NOT NULL DEFAULT 0,
        "global_discount" numeric(12, 2) NOT NULL DEFAULT 0,
        "global_discount_type" varchar(16) NOT NULL DEFAULT 'percent',
        "total" numeric(12, 2) NOT NULL DEFAULT 0,
        "total_khr" numeric(14, 0) NOT NULL DEFAULT 0,
        "created_by_id" integer NULL REFERENCES "users"("id") ON DELETE SET NULL,
        "created_by" varchar(120) NOT NULL DEFAULT 'Staff',
        "converted_sale_id" integer NULL REFERENCES "sales"("id") ON DELETE SET NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "quote_items" (
        "id" SERIAL PRIMARY KEY,
        "quote_id" integer NOT NULL REFERENCES "quotes"("id") ON DELETE CASCADE,
        "product_id" integer NULL REFERENCES "products"("id") ON DELETE SET NULL,
        "product_code" varchar(64) NOT NULL DEFAULT '',
        "name" varchar(255) NOT NULL,
        "unit" varchar(32) NOT NULL DEFAULT 'm',
        "quantity" numeric(12, 4) NOT NULL DEFAULT 1,
        "price" numeric(12, 2) NOT NULL DEFAULT 0,
        "discount" numeric(12, 2) NOT NULL DEFAULT 0,
        "discount_type" varchar(16) NOT NULL DEFAULT 'percent',
        "net_line_total" numeric(12, 2) NOT NULL DEFAULT 0
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_quotes_created_at" ON "quotes" ("created_at" DESC)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_quote_items_quote_id" ON "quote_items" ("quote_id")
    `);

    // Enable the new quotations module in platform_settings
    await queryRunner.query(`
      UPDATE "platform_settings"
      SET "features" = jsonb_set(
        COALESCE("features", '{}'::jsonb),
        '{quotations}',
        'true'::jsonb,
        true
      )
      WHERE "id" = 1
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "platform_settings"
      SET "features" = COALESCE("features", '{}'::jsonb) - 'quotations'
      WHERE "id" = 1
    `);
    await queryRunner.query(`DROP TABLE IF EXISTS "quote_items"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "quotes"`);
    await queryRunner.query(`DROP SEQUENCE IF EXISTS "quote_reference_seq"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "exchange_rate_settings"`);
  }
}
