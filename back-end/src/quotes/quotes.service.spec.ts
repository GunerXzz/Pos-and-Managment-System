import { QuotesService } from './quotes.service';

describe('QuotesService (Sample Invoice / Quotations)', () => {
  const cashierActor = {
    id: 2,
    username: 'cashier1',
    name: 'Cashier One',
    group: { code: 'CASHIER' },
  } as any;

  function buildService(activeRate = 4012) {
    let seq = 0;
    const dataSource = {
      query: jest.fn(async () => [{ seq: ++seq }]),
    };

    const savedQuotes: any[] = [];
    const quoteRepo = {
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async (entity) => {
        const saved = {
          ...entity,
          id: entity.id ?? savedQuotes.length + 1,
          createdAt: entity.createdAt ?? new Date('2026-12-21T04:00:00.000Z'),
          updatedAt: new Date('2026-12-21T04:00:00.000Z'),
          items: (entity.items || []).map((it: any, idx: number) => ({
            ...it,
            id: idx + 1,
          })),
        };
        const existingIdx = savedQuotes.findIndex((q) => q.id === saved.id);
        if (existingIdx >= 0) savedQuotes[existingIdx] = saved;
        else savedQuotes.push(saved);
        return saved;
      }),
      find: jest.fn(async () => savedQuotes),
      findOne: jest.fn(async ({ where }: any) =>
        savedQuotes.find((q) => q.id === where.id) ?? null,
      ),
      remove: jest.fn(async (q) => q),
    };

    const productRepo = {
      find: jest.fn(async () => [
        { id: 10, code: 'OC-11', name: 'ផាមួងលាតរងជើង', unit: 'kben', price: '180.00', stock: '5.0000' },
      ]),
    };

    const auditService = { log: jest.fn(async () => undefined) };
    const settingsService = { getActiveRateValue: jest.fn(async () => activeRate) };

    const service = new QuotesService(
      dataSource as any,
      quoteRepo as any,
      productRepo as any,
      auditService as any,
      settingsService as any,
    );

    return { service, productRepo, quoteRepo, auditService };
  }

  it('creates a quotation with exact active NBC rate and never mutates product stock', async () => {
    const { service, productRepo } = buildService(4012);

    const quote = await service.createQuote(
      {
        customer_name: 'Sokha Chann',
        customer_phone: '012 889 456',
        valid_until: '2026-12-28',
        items: [{ product_id: 10, quantity: 1, discount: 10, discountType: 'percent' }],
      },
      cashierActor,
    );

    expect(quote.reference_no).toMatch(/^QT\d{2}\/0001$/);
    expect(quote.status).toBe('DRAFT');
    expect(quote.subtotal).toBe(180);
    expect(quote.itemDiscounts).toBe(18);
    expect(quote.total).toBe(162);
    expect(quote.exchange_rate).toBe(4012);
    // 162 * 4012 = 649,944 -> rounded to nearest 100 KHR = 649,900
    expect(quote.totalKHR).toBe(649900);
    expect(productRepo.find).toHaveBeenCalledTimes(1);
    // Product repo has no save/update calls -> stock is never touched
    expect((productRepo as any).save).toBeUndefined();
  });

  it('marks a quotation as CONVERTED and links converted_sale_id', async () => {
    const { service } = buildService(4100);
    const created = await service.createQuote(
      { items: [{ product_id: 10, quantity: 1 }] },
      cashierActor,
    );
    const updated = await service.updateStatus(
      created.id,
      { status: 'CONVERTED', converted_sale_id: 42 },
      cashierActor,
    );
    expect(updated.status).toBe('CONVERTED');
    expect(updated.converted_sale_id).toBe(42);
    // Converted quote cannot be modified or deleted
    await expect(
      service.updateStatus(created.id, { status: 'DRAFT' }, cashierActor),
    ).rejects.toThrow();
    await expect(service.deleteQuote(created.id, cashierActor)).rejects.toThrow();
  });

  it('stores raw percentage value for globalDiscount when globalDiscountType is percent', async () => {
    const { service } = buildService(4100);
    const quote = await service.createQuote(
      {
        items: [{ product_id: 10, quantity: 2 }], // $360 subtotal
        global_discount: 10,
        global_discount_type: 'percent',
      },
      cashierActor,
    );
    expect(quote.globalDiscountType).toBe('percent');
    expect(quote.globalDiscount).toBe(10); // raw 10%, not $36
    expect(quote.total).toBe(324); // $360 - 10% = $324
  });

  it('prevents another cashier from updating status of a quote they did not create', async () => {
    const { service } = buildService(4100);
    const created = await service.createQuote(
      { items: [{ product_id: 10, quantity: 1 }] },
      cashierActor,
    );
    const otherCashier = { id: 9, name: 'Other', group: { code: 'CASHIER' } } as any;
    await expect(
      service.updateStatus(created.id, { status: 'CANCELLED' }, otherCashier),
    ).rejects.toThrow();
  });
});
