import Decimal from 'decimal.js';
import { FX_RATE, roundKHR } from '../common/currency-policy';

export interface ParsedBpasUnit {
  legacyId: number;
  code: string;
  name: string;
  baseUnitLegacyId: number | null;
  conversionFactor: string;
}

export interface ParsedBpasCategory {
  legacyId: number;
  code: string;
  name: string;
  parentLegacyId: number | null;
  status: string;
  isActive: boolean;
}

export interface ParsedBpasProduct {
  legacyId: number;
  code: string;
  name: string;
  price: string;
  cost: string;
  unitCode: string;
  purchaseUnitLegacyId: number | null;
  saleUnitLegacyId: number | null;
  categoryLegacyId: number | null;
  image: string;
  isService: boolean;
  stock: string;
  alertQuantity: string;
  isActive: boolean;
}

export interface ParsedBpasSaleLine {
  legacyId: number;
  legacySaleId: number;
  legacyProductId: number;
  productCode: string;
  name: string;
  unit: string;
  cost: string;
  price: string;
  quantity: string;
  discount: string;
  discountType: 'percent' | 'fixed';
  lineDiscountAmount: string;
  netLineTotal: string;
  isService: boolean;
}

export interface ParsedBpasSale {
  legacyId: number;
  referenceNo: string;
  createdAt: Date;
  subtotal: string;
  itemDiscounts: string;
  globalDiscount: string;
  globalDiscountType: 'percent' | 'fixed';
  total: string;
  exchangeRate: string;
  totalKHR: string;
  amountPaid: string;
  saleStatus: string;
  invoiceStatus: 'NEW' | 'RETURN';
  paymentStatus: string;
  paymentMethod: string;
  customerName: string;
  customerPhone: string;
  cashierName: string;
  items: ParsedBpasSaleLine[];
}

export interface BpasImportBundle {
  units: ParsedBpasUnit[];
  categories: ParsedBpasCategory[];
  products: ParsedBpasProduct[];
  sales: ParsedBpasSale[];
  warnings: string[];
}

type SqlRow = Record<string, string | null>;

/**
 * Parse a single SQL VALUES tuple body (without outer parentheses) into raw values.
 * Handles MySQL single-quoted strings with backslash escapes (\', \\, \n, \r, \t)
 * and doubled single quotes ('').
 */
export function parseSqlValuesList(valuesSegment: string): (string | null)[] {
  const result: (string | null)[] = [];
  let i = 0;
  const n = valuesSegment.length;

  while (i < n) {
    while (i < n && /\s/.test(valuesSegment[i])) i++;
    if (i >= n) break;

    if (valuesSegment[i] === "'") {
      i++; // skip opening quote
      let buf = '';
      while (i < n) {
        const ch = valuesSegment[i];
        if (ch === '\\' && i + 1 < n) {
          const next = valuesSegment[i + 1];
          if (next === 'n') buf += '\n';
          else if (next === 'r') buf += '\r';
          else if (next === 't') buf += '\t';
          else if (next === '0') buf += '\0';
          else buf += next;
          i += 2;
        } else if (ch === "'" && i + 1 < n && valuesSegment[i + 1] === "'") {
          buf += "'";
          i += 2;
        } else if (ch === "'") {
          i++; // skip closing quote
          break;
        } else {
          buf += ch;
          i++;
        }
      }
      result.push(buf);
      while (i < n && valuesSegment[i] !== ',') i++;
      if (i < n && valuesSegment[i] === ',') i++;
    } else {
      let start = i;
      while (i < n && valuesSegment[i] !== ',') i++;
      const token = valuesSegment.slice(start, i).trim();
      result.push(token.toUpperCase() === 'NULL' ? null : token);
      if (i < n && valuesSegment[i] === ',') i++;
    }
  }

  return result;
}

/**
 * Parse a single `INSERT INTO \`table\` (\`c1\`, \`c2\`) VALUES (...);` line.
 */
export function parseInsertLine(line: string): { table: string; row: SqlRow } | null {
  const m = line.match(/^INSERT INTO `([^`]+)` \(([^)]+)\) VALUES \((.*)\);$/);
  if (!m) return null;

  const table = m[1];
  const columns = m[2]
    .split(',')
    .map((c) => c.trim().replace(/^`|`$/g, ''));
  const values = parseSqlValuesList(m[3]);

  const row: SqlRow = {};
  for (let idx = 0; idx < columns.length; idx++) {
    row[columns[idx]] = idx < values.length ? values[idx] : null;
  }
  return { table, row };
}

function toDec(val: string | null | undefined, fallback = '0'): Decimal {
  if (val === null || val === undefined) return new Decimal(fallback);
  const cleaned = String(val).trim();
  if (!cleaned) return new Decimal(fallback);
  try {
    return new Decimal(cleaned);
  } catch {
    return new Decimal(fallback);
  }
}

function toIntOrNull(val: string | null | undefined): number | null {
  if (val === null || val === undefined) return null;
  const n = Number(String(val).trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.trunc(n);
}

function parseDiscountSpec(raw: string | null | undefined): {
  discount: string;
  discountType: 'percent' | 'fixed';
} {
  const str = (raw || '').trim();
  if (!str || str === '0') {
    return { discount: '0.0000', discountType: 'percent' };
  }
  if (str.endsWith('%')) {
    const num = toDec(str.slice(0, -1), '0');
    return { discount: num.toFixed(4), discountType: 'percent' };
  }
  const num = toDec(str, '0');
  return { discount: num.toFixed(4), discountType: 'fixed' };
}

function parseMysqlDate(raw: string | null | undefined): Date {
  if (!raw || !raw.trim()) return new Date();
  const s = raw.trim();
  // MySQL datetime "YYYY-MM-DD HH:mm:ss" -> Asia/Phnom_Penh (+07:00)
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s)) {
    const parsed = new Date(s.replace(' ', 'T') + '+07:00');
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const fallback = new Date(s);
  return Number.isNaN(fallback.getTime()) ? new Date() : fallback;
}

function normalizePaymentMethod(raw: string | null | undefined): string {
  const s = (raw || '').trim().toLowerCase();
  if (!s || s === 'cash') return 'cash';
  if (s.includes('aba') || s.includes('khqr') || s.includes('qr') || s.includes('bank')) {
    return 'khqr';
  }
  return s;
}

function normalizePaymentStatus(raw: string | null | undefined): string {
  const s = (raw || '').trim().toLowerCase();
  if (s === 'paid') return 'paid';
  if (s === 'partial') return 'partial';
  if (s === 'due' || s === 'pending') return 'pending';
  return 'paid';
}

function normalizeSaleStatus(raw: string | null | undefined): string {
  const s = (raw || '').trim().toLowerCase();
  if (s === 'returned') return 'returned';
  if (s === 'pending') return 'pending';
  return 'completed';
}

/**
 * Parse a complete BPAS MySQL dump string and transform its tables
 * into clean, validated records ready for PostgreSQL import.
 */
export function parseBpasDump(sqlContent: string): BpasImportBundle {
  const warnings: string[] = [];
  const rawUnits: SqlRow[] = [];
  const rawCategories: SqlRow[] = [];
  const rawProducts: SqlRow[] = [];
  const rawWarehouseProducts: SqlRow[] = [];
  const rawSales: SqlRow[] = [];
  const rawSaleItems: SqlRow[] = [];
  const rawUsers: SqlRow[] = [];
  const rawCompanies: SqlRow[] = [];
  const rawPayments: SqlRow[] = [];

  const targetTables = new Set([
    'bpas_units',
    'bpas_categories',
    'bpas_products',
    'bpas_warehouses_products',
    'bpas_sales',
    'bpas_sale_items',
    'bpas_users',
    'bpas_companies',
    'bpas_payments',
  ]);

  // Reassemble any multi-line INSERT statements that end with `);`
  const lines = sqlContent.split(/\r?\n/);
  let pendingInsert = '';

  const processLine = (fullLine: string) => {
    const parsed = parseInsertLine(fullLine);
    if (!parsed) {
      warnings.push(`Skipped unparseable INSERT statement: ${fullLine.slice(0, 100)}...`);
      return;
    }
    switch (parsed.table) {
      case 'bpas_units':
        rawUnits.push(parsed.row);
        break;
      case 'bpas_categories':
        rawCategories.push(parsed.row);
        break;
      case 'bpas_products':
        rawProducts.push(parsed.row);
        break;
      case 'bpas_warehouses_products':
        rawWarehouseProducts.push(parsed.row);
        break;
      case 'bpas_sales':
        rawSales.push(parsed.row);
        break;
      case 'bpas_sale_items':
        rawSaleItems.push(parsed.row);
        break;
      case 'bpas_users':
        rawUsers.push(parsed.row);
        break;
      case 'bpas_companies':
        rawCompanies.push(parsed.row);
        break;
      case 'bpas_payments':
        rawPayments.push(parsed.row);
        break;
    }
  };

  for (const line of lines) {
    if (pendingInsert) {
      pendingInsert += '\n' + line;
      if (line.trimEnd().endsWith(');')) {
        processLine(pendingInsert.trim());
        pendingInsert = '';
      }
      continue;
    }

    if (!line.startsWith('INSERT INTO `')) continue;
    const tableMatch = line.match(/^INSERT INTO `([^`]+)`/);
    if (!tableMatch || !targetTables.has(tableMatch[1])) continue;

    if (line.trimEnd().endsWith(');')) {
      processLine(line.trim());
    } else {
      pendingInsert = line;
    }
  }

  // 1. Units
  const unitCodeByLegacyId = new Map<number, string>();
  const seenUnitCodes = new Set<string>();
  const units: ParsedBpasUnit[] = [];

  for (const r of rawUnits) {
    const legacyId = Number(r.id);
    const code = (r.code || `UNIT-${legacyId}`).trim();
    const name = (r.name || code).trim();
    if (seenUnitCodes.has(code.toLowerCase())) {
      warnings.push(`Duplicate unit code "${code}" (legacy id=${legacyId}) skipped.`);
      continue;
    }
    seenUnitCodes.add(code.toLowerCase());
    unitCodeByLegacyId.set(legacyId, code);

    const opVal = toDec(r.operation_value, '1');
    units.push({
      legacyId,
      code,
      name,
      baseUnitLegacyId: toIntOrNull(r.base_unit),
      conversionFactor: opVal.gt(0) ? opVal.toFixed(4) : '1.0000',
    });
  }

  // 2. Categories
  const seenCategoryCodes = new Set<string>();
  const categories: ParsedBpasCategory[] = [];

  for (const r of rawCategories) {
    const legacyId = Number(r.id);
    let code = (r.code || `CAT-${legacyId}`).trim();
    if (seenCategoryCodes.has(code.toLowerCase())) {
      code = `${code}-${legacyId}`;
      warnings.push(`Duplicate category code renamed to "${code}" (legacy id=${legacyId}).`);
    }
    seenCategoryCodes.add(code.toLowerCase());

    const isHidden = (r.status || '').trim().toLowerCase() === 'hide';
    categories.push({
      legacyId,
      code,
      name: (r.name || code).trim(),
      parentLegacyId: toIntOrNull(r.parent_id),
      status: isHidden ? 'Inactive' : 'Active',
      isActive: !isHidden,
    });
  }

  // 3. Warehouse stock map (sum across warehouses per product_id)
  const stockByProductId = new Map<number, Decimal>();
  for (const r of rawWarehouseProducts) {
    const productId = Number(r.product_id);
    if (!Number.isFinite(productId)) continue;
    const prev = stockByProductId.get(productId) ?? new Decimal(0);
    stockByProductId.set(productId, prev.plus(toDec(r.quantity, '0')));
  }

  // 4. Products
  const seenProductCodes = new Set<string>();
  const products: ParsedBpasProduct[] = [];

  for (const r of rawProducts) {
    const legacyId = Number(r.id);
    let code = (r.code || `PROD-${legacyId}`).trim();
    if (seenProductCodes.has(code.toLowerCase())) {
      code = `${code}-${legacyId}`;
      warnings.push(`Duplicate product code renamed to "${code}" (legacy id=${legacyId}).`);
    }
    seenProductCodes.add(code.toLowerCase());

    const unitLegacyId = toIntOrNull(r.sale_unit) ?? toIntOrNull(r.unit);
    const unitCode = (unitLegacyId && unitCodeByLegacyId.get(unitLegacyId)) || 'm';
    const warehouseStock = stockByProductId.get(legacyId);
    const finalStock = warehouseStock !== undefined ? warehouseStock : toDec(r.quantity, '0');
    const isService = (r.type || '').trim().toLowerCase() === 'service';
    const isHidden = r.hide === '1' || r.hide_pos === '1';

    products.push({
      legacyId,
      code,
      name: (r.name || code).trim(),
      price: toDec(r.price, '0').toFixed(4),
      cost: toDec(r.cost, '0').toFixed(4),
      unitCode,
      purchaseUnitLegacyId: toIntOrNull(r.purchase_unit),
      saleUnitLegacyId: toIntOrNull(r.sale_unit) ?? toIntOrNull(r.unit),
      categoryLegacyId: toIntOrNull(r.category_id),
      image: (r.image && r.image !== 'no_image.png' ? r.image.trim() : ''),
      isService,
      stock: finalStock.toFixed(4),
      alertQuantity: toDec(r.alert_quantity, '0').toFixed(4),
      isActive: !isHidden,
    });
  }

  // 5. Lookup maps for cashier display names, customer phones, and payment methods
  const userDisplayById = new Map<number, string>();
  for (const u of rawUsers) {
    const id = Number(u.id);
    const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
    userDisplayById.set(id, fullName || (u.username || 'Staff').trim());
  }

  const companyPhoneById = new Map<number, string>();
  for (const c of rawCompanies) {
    const id = Number(c.id);
    if (c.phone && c.phone.trim()) {
      companyPhoneById.set(id, c.phone.trim());
    }
  }

  const paymentMethodBySaleId = new Map<number, string>();
  for (const p of rawPayments) {
    const saleId = toIntOrNull(p.sale_id);
    if (saleId && p.paid_by && !paymentMethodBySaleId.has(saleId)) {
      paymentMethodBySaleId.set(saleId, normalizePaymentMethod(p.paid_by));
    }
  }

  // 6. Group sale items by legacy sale_id
  const itemsBySaleId = new Map<number, ParsedBpasSaleLine[]>();
  for (const item of rawSaleItems) {
    const legacySaleId = Number(item.sale_id);
    const legacyProductId = Number(item.product_id);
    const qty = toDec(item.quantity, '1');
    const unitPrice = toDec(item.real_unit_price || item.unit_price || item.net_unit_price, '0');
    const lineDiscAmt = toDec(item.item_discount, '0');
    const subtotal = toDec(item.subtotal, unitPrice.mul(qty).minus(lineDiscAmt).toFixed(4));
    const discSpec = parseDiscountSpec(item.discount);
    const unitLegacyId = toIntOrNull(item.product_unit_id);
    const unitCode =
      (item.product_unit_code && item.product_unit_code.trim()) ||
      (unitLegacyId && unitCodeByLegacyId.get(unitLegacyId)) ||
      'm';

    const parsedLine: ParsedBpasSaleLine = {
      legacyId: Number(item.id),
      legacySaleId,
      legacyProductId,
      productCode: (item.product_code || `PROD-${legacyProductId}`).trim(),
      name: (item.product_name || item.product_code || 'Legacy Item').trim(),
      unit: unitCode,
      cost: toDec(item.cost, '0').toFixed(4),
      price: unitPrice.toFixed(4),
      quantity: qty.toFixed(4),
      discount: discSpec.discount,
      discountType: discSpec.discountType,
      lineDiscountAmount: lineDiscAmt.toFixed(4),
      netLineTotal: subtotal.toFixed(4),
      isService: (item.product_type || '').trim().toLowerCase() === 'service',
    };

    const list = itemsBySaleId.get(legacySaleId) ?? [];
    list.push(parsedLine);
    itemsBySaleId.set(legacySaleId, list);
  }

  // 7. Sales
  const seenSaleRefs = new Set<string>();
  const sales: ParsedBpasSale[] = [];

  for (const s of rawSales) {
    const legacyId = Number(s.id);
    let refNo = (s.reference_no || `BPAS-${legacyId}`).trim();
    if (seenSaleRefs.has(refNo)) {
      refNo = `${refNo}-${legacyId}`;
      warnings.push(`Duplicate sale reference renamed to "${refNo}" (legacy id=${legacyId}).`);
    }
    seenSaleRefs.add(refNo);

    const totalDec = toDec(s.grand_total || s.total, '0');
    const itemDiscountsDec = toDec(s.product_discount, '0');
    const orderDiscSpec = parseDiscountSpec(s.order_discount_id || s.order_discount);
    const subtotalDec = toDec(s.total, totalDec.toFixed(4)).plus(itemDiscountsDec);
    const paidDec = toDec(s.paid, '0');
    const rateDec = toDec(s.currency_rate_kh, FX_RATE.toString());
    const effectiveRate = rateDec.gt(0) ? rateDec : FX_RATE;
    const totalKHR = roundKHR(totalDec.mul(effectiveRate)).toFixed(0);

    const customerId = toIntOrNull(s.customer_id);
    const createdById = toIntOrNull(s.created_by);
    const paymentMethod =
      paymentMethodBySaleId.get(legacyId) || normalizePaymentMethod(s.payment_method);

    const saleStatus = normalizeSaleStatus(s.sale_status);
    const invoiceStatus: 'NEW' | 'RETURN' =
      saleStatus === 'returned' || totalDec.lt(0) ? 'RETURN' : 'NEW';

    sales.push({
      legacyId,
      referenceNo: refNo,
      createdAt: parseMysqlDate(s.date),
      subtotal: subtotalDec.toFixed(4),
      itemDiscounts: itemDiscountsDec.toFixed(4),
      globalDiscount: orderDiscSpec.discount,
      globalDiscountType: orderDiscSpec.discountType,
      total: totalDec.toFixed(4),
      exchangeRate: effectiveRate.toFixed(4),
      totalKHR,
      amountPaid: paidDec.toFixed(4),
      saleStatus,
      invoiceStatus,
      paymentStatus: normalizePaymentStatus(s.payment_status),
      paymentMethod,
      customerName: (s.customer || 'General Customer').trim(),
      customerPhone: (customerId && companyPhoneById.get(customerId)) || '',
      cashierName: (createdById && userDisplayById.get(createdById)) || 'Legacy Staff',
      items: itemsBySaleId.get(legacyId) ?? [],
    });
  }

  return { units, categories, products, sales, warnings };
}
