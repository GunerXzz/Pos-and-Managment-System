import { parseBpasDump, parseInsertLine, parseSqlValuesList } from './bpas-parser';

describe('bpas-parser', () => {
  it('parses MySQL values with Khmer UTF-8 text, escaped quotes, and NULLs', () => {
    const vals = parseSqlValuesList(
      `1, 'OC-01', 'ផាមួង''ពេជ្រ\\'សូត្រខ្មែរ', NULL, '180.0000', 0`,
    );
    expect(vals).toEqual([
      '1',
      'OC-01',
      `ផាមួង'ពេជ្រ'សូត្រខ្មែរ`,
      null,
      '180.0000',
      '0',
    ]);
  });

  it('parses INSERT INTO statements into keyed row objects', () => {
    const parsed = parseInsertLine(
      "INSERT INTO `bpas_units` (`id`, `code`, `name`, `base_unit`) VALUES (3, 'Kben', 'ក្បិន', NULL);",
    );
    expect(parsed).toEqual({
      table: 'bpas_units',
      row: {
        id: '3',
        code: 'Kben',
        name: 'ក្បិន',
        base_unit: null,
      },
    });
  });

  it('transforms units, categories, products with warehouse stock, and sales cleanly', () => {
    const sampleDump = [
      "INSERT INTO `bpas_units` (`id`, `code`, `name`, `base_unit`, `operation_value`) VALUES (5, 'PC', 'ក្បិន', NULL, NULL);",
      "INSERT INTO `bpas_categories` (`id`, `code`, `name`, `parent_id`, `status`) VALUES (6, 'C005', 'ផាមួង OC+OF', 0, 'show');",
      "INSERT INTO `bpas_products` (`id`, `code`, `name`, `unit`, `purchase_unit`, `sale_unit`, `cost`, `price`, `alert_quantity`, `image`, `category_id`, `quantity`, `type`, `hide`) VALUES (1, 'OC-01', 'ផាមួងពេជ្រសូត្រខ្មែរ', 5, 5, 5, '135.0000', '180.0000', '2.00', 'no_image.png', 6, '1.00', 'standard', 0);",
      "INSERT INTO `bpas_warehouses_products` (`id`, `product_id`, `warehouse_id`, `quantity`) VALUES (1, 1, 1, '3.5000');",
      "INSERT INTO `bpas_users` (`id`, `first_name`, `last_name`, `username`) VALUES (1, 'SEANG', 'Kimpheng', 'kimpheng');",
      "INSERT INTO `bpas_companies` (`id`, `name`, `phone`) VALUES (2, 'General Customer', '089616363');",
      "INSERT INTO `bpas_payments` (`id`, `sale_id`, `paid_by`) VALUES (10, 2, 'ABA');",
      "INSERT INTO `bpas_sales` (`id`, `date`, `reference_no`, `customer_id`, `customer`, `product_discount`, `order_discount_id`, `order_discount`, `total`, `grand_total`, `sale_status`, `payment_status`, `paid`, `payment_method`, `currency_rate_kh`, `created_by`) VALUES (2, '2026-08-03 16:38:00', 'POS26/0001', 2, 'General Customer', '18.0000', '0', '0.0000', '162.0000', '162.0000', 'completed', 'paid', '162.0000', NULL, '4100', 1);",
      "INSERT INTO `bpas_sale_items` (`id`, `sale_id`, `product_id`, `product_code`, `product_name`, `product_type`, `cost`, `real_unit_price`, `unit_price`, `quantity`, `product_unit_id`, `product_unit_code`, `discount`, `item_discount`, `subtotal`) VALUES (2, 2, 1, 'OC-01', 'ផាមួងពេជ្រសូត្រខ្មែរ', 'standard', '135.0000', '180.0000', '180.0000', '1.0000', 5, 'PC', '10%', '18.0000', '162.0000');",
    ].join('\n');

    const bundle = parseBpasDump(sampleDump);

    expect(bundle.warnings).toEqual([]);
    expect(bundle.units).toHaveLength(1);
    expect(bundle.units[0].code).toBe('PC');

    expect(bundle.categories).toHaveLength(1);
    expect(bundle.categories[0].parentLegacyId).toBeNull();
    expect(bundle.categories[0].status).toBe('Active');

    expect(bundle.products).toHaveLength(1);
    expect(bundle.products[0].stock).toBe('3.5000'); // prefers warehouse stock over bpas_products.quantity
    expect(bundle.products[0].image).toBe(''); // strips placeholder no_image.png
    expect(bundle.products[0].unitCode).toBe('PC');

    expect(bundle.sales).toHaveLength(1);
    expect(bundle.sales[0].referenceNo).toBe('POS26/0001');
    expect(bundle.sales[0].cashierName).toBe('SEANG Kimpheng');
    expect(bundle.sales[0].customerPhone).toBe('089616363');
    expect(bundle.sales[0].paymentMethod).toBe('khqr');
    expect(bundle.sales[0].totalKHR).toBe('664200');
    expect(bundle.sales[0].items).toHaveLength(1);
    expect(bundle.sales[0].items[0].discount).toBe('10.0000');
    expect(bundle.sales[0].items[0].discountType).toBe('percent');
    expect(bundle.sales[0].invoiceStatus).toBe('NEW');
  });

  it('marks returned or negative-total BPAS invoices as invoiceStatus RETURN', () => {
    const dump = [
      "INSERT INTO `bpas_sales` (`id`, `date`, `reference_no`, `customer`, `total`, `grand_total`, `sale_status`, `payment_status`, `paid`, `currency_rate_kh`) VALUES (21, '2026-08-29 11:00:00', 'POS26/0010', 'Walk In', '-260.0000', '-260.0000', 'returned', 'pending', '0.0000', '4050');",
    ].join('\n');
    const bundle = parseBpasDump(dump);
    expect(bundle.sales).toHaveLength(1);
    expect(bundle.sales[0].saleStatus).toBe('returned');
    expect(bundle.sales[0].invoiceStatus).toBe('RETURN');
  });
});
