import { HistoryService } from './history.service';

describe('HistoryService (Universal History)', () => {
  const adminActor = { id: 1, name: 'Admin', group: { code: 'ADMIN' } } as any;
  const cashierActor = { id: 2, name: 'Cashier', group: { code: 'CASHIER' } } as any;

  function buildService() {
    const saleRepo = {
      find: jest.fn(async () => [
        {
          id: 10,
          referenceNo: 'POS26/0038',
          invoiceStatus: 'NEW',
          customerName: 'Sokha',
          paymentMethod: 'cash',
          total: '120.00',
          cashierId: 2,
          cashierName: 'Cashier',
          createdAt: new Date('2026-12-21T08:00:00.000Z'),
        },
      ]),
    };
    const quoteRepo = {
      find: jest.fn(async () => [
        {
          id: 3,
          referenceNo: 'QT26/0001',
          status: 'DRAFT',
          customerName: 'Bopha',
          validUntil: '2026-12-28',
          total: '200.00',
          createdById: 2,
          createdBy: 'Cashier',
          createdAt: new Date('2026-12-21T09:00:00.000Z'),
        },
      ]),
    };
    const registerRepo = {
      find: jest.fn(async () => [
        {
          id: 1,
          status: 'CLOSED',
          openingUsd: '100.00',
          openingKhr: '200000',
          countedUsd: '220.00',
          varianceUsd: '0.00',
          salesCount: 1,
          openedById: 2,
          openedByName: 'Cashier',
          closedById: 2,
          closedByName: 'Cashier',
          openedAt: new Date('2026-12-21T02:00:00.000Z'),
          closedAt: new Date('2026-12-21T10:00:00.000Z'),
        },
      ]),
    };
    const movementRepo = {
      find: jest.fn(async () => [
        {
          id: 5,
          referenceNo: 'ADJ-001',
          productId: 1,
          product: { name: 'Silk Gold' },
          unit: 'm',
          quantity: '5',
          movementType: 'adjustment_addition',
          reason: 'Restock',
          actorId: 1,
          actorName: 'Admin',
          createdAt: new Date('2026-12-21T07:00:00.000Z'),
        },
      ]),
    };
    const auditRepo = {
      find: jest.fn(async () => [
        {
          id: 99,
          action: 'PLATFORM_FEATURES_UPDATED',
          entityId: '1',
          description: 'Updated platform modules',
          actorId: 1,
          userName: 'Admin',
          outcome: 'success',
          createdAt: new Date('2026-12-21T06:00:00.000Z'),
        },
      ]),
    };

    const service = new HistoryService(
      saleRepo as any,
      quoteRepo as any,
      registerRepo as any,
      movementRepo as any,
      auditRepo as any,
    );
    return { service, saleRepo, quoteRepo, registerRepo, movementRepo, auditRepo };
  }

  it('aggregates all categories sorted newest-first for Admin', async () => {
    const { service } = buildService();
    const res = await service.getUniversalHistory(adminActor);

    expect(res.is_scoped_to_self).toBe(false);
    expect(res.counts.all).toBe(5);
    expect(res.counts.sales).toBe(1);
    expect(res.counts.quotes).toBe(1);
    expect(res.counts.registers).toBe(1);
    expect(res.counts.adjustments).toBe(1);
    expect(res.counts.settings).toBe(1);
    // Newest first: Register Closed (10:00) -> Quote (09:00) -> Sale (08:00)
    expect(res.items[0].id).toBe('register-1');
    expect(res.items[1].id).toBe('quote-3');
    expect(res.items[2].id).toBe('sale-10');
  });

  it('scopes queries strictly to own records and hides adjustments/settings for Cashier', async () => {
    const { service, saleRepo, quoteRepo, movementRepo } = buildService();
    const res = await service.getUniversalHistory(cashierActor);

    expect(res.is_scoped_to_self).toBe(true);
    expect(saleRepo.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { cashierId: 2 } }),
    );
    expect(quoteRepo.find).toHaveBeenCalledWith(
      expect.objectContaining({ where: { createdById: 2 } }),
    );
    expect(movementRepo.find).not.toHaveBeenCalled();
  });
});
