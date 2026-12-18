import { ConflictException } from '@nestjs/common';
import { RegistersService } from './registers.service';
import { PosRegister } from './entities/pos-register.entity';
import { User } from '../users/entities/user.entity';

function makeUser(role: string, id = 1, name = 'Test User'): User {
  return {
    id,
    name,
    username: role.toLowerCase(),
    group: { id: 1, code: role, name: role, description: '', status: 1 },
  } as unknown as User;
}

function makeQueryBuilder(rows: any[]) {
  return {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockResolvedValue(rows),
  };
}

describe('RegistersService', () => {
  const createDeps = (opts: {
    openShift?: PosRegister | null;
    sales?: any[];
    returns?: any[];
  } = {}) => {
    let storedShift: PosRegister | null = opts.openShift ?? null;
    const registerRepo = {
      findOne: jest.fn().mockImplementation(async () => storedShift),
      find: jest.fn().mockImplementation(async () => (storedShift ? [storedShift] : [])),
      create: jest.fn().mockImplementation((input) => ({
        id: 1,
        openedAt: new Date('2026-12-17T02:00:00Z'),
        ...input,
      })),
      save: jest.fn().mockImplementation(async (entity) => {
        storedShift = entity;
        return entity;
      }),
    };
    const saleRepo = {
      createQueryBuilder: jest.fn().mockReturnValue(makeQueryBuilder(opts.sales ?? [])),
    };
    const returnRepo = {
      createQueryBuilder: jest.fn().mockReturnValue(makeQueryBuilder(opts.returns ?? [])),
    };
    const auditService = { log: jest.fn().mockResolvedValue(undefined) };

    const service = new RegistersService(
      registerRepo as any,
      saleRepo as any,
      returnRepo as any,
      auditService as any,
    );

    return { service, registerRepo, auditService };
  };

  it('opens a shared register shift and rejects opening a second shift simultaneously', async () => {
    const { service } = createDeps();
    const cashier = makeUser('CASHIER', 2, 'Sokha');

    const res = await service.openRegister(
      { opening_usd: 100, opening_khr: 200000, opening_note: 'Morning float' },
      cashier,
    );

    expect(res.is_open).toBe(true);
    expect(res.shift.opening_usd).toBe(100);
    expect(res.shift.opening_khr).toBe(200000);
    // Blind mode enforced for cashier
    expect(res.shift.blind_mode).toBe(true);
    expect(res.shift.live_summary).toBeNull();

    await expect(
      service.openRegister({ opening_usd: 50, opening_khr: 0 }, cashier),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('exposes live expected totals to ADMIN/PLATFORM_OWNER while hiding them from CASHIER', async () => {
    const openShift: PosRegister = {
      id: 1,
      status: 'OPEN',
      openedById: 2,
      openedByName: 'Sokha',
      openedAt: new Date('2026-12-17T02:00:00Z'),
      openingUsd: '100.00',
      openingKhr: '200000',
      openingNote: '',
    } as PosRegister;

    const { service } = createDeps({
      openShift,
      sales: [
        {
          invoiceStatus: 'NEW',
          paymentMethod: 'cash',
          cashTenderedUsd: '60.0000',
          cashTenderedKhr: '0.00',
          changeUsd: '10.0000',
          changeKhr: '0.00',
          additionalPaymentUsd: '50.0000',
          amountPaid: '50.0000',
        },
        {
          invoiceStatus: 'NEW',
          paymentMethod: 'khqr',
          additionalPaymentUsd: '80.0000',
          amountPaid: '80.0000',
        },
      ],
      returns: [
        {
          payoutCurrency: 'KHR',
          payoutAmount: '41000.0000',
          totalRefund: '10.0000',
        },
      ],
    });

    const cashierView = await service.getCurrentStatus(makeUser('CASHIER', 2));
    expect(cashierView.is_open).toBe(true);
    expect(cashierView.shift?.blind_mode).toBe(true);
    expect(cashierView.shift?.live_summary).toBeNull();

    const ownerView = await service.getCurrentStatus(makeUser('PLATFORM_OWNER', 3));
    expect(ownerView.shift?.blind_mode).toBe(false);
    expect(ownerView.shift?.live_summary).toEqual({
      sales_count: 2,
      cash_sales_usd: 50,
      cash_sales_khr: 0,
      khqr_sales_usd: 80,
      card_sales_usd: 0,
      cash_refunds_usd: 0,
      cash_refunds_khr: 41000,
      expected_usd: 150,
      expected_khr: 159000,
    });
  });

  it('closes shift with dual-currency reconciliation and over/short variance', async () => {
    const openShift: PosRegister = {
      id: 1,
      status: 'OPEN',
      openedById: 2,
      openedByName: 'Sokha',
      openedAt: new Date('2026-12-17T02:00:00Z'),
      openingUsd: '100.00',
      openingKhr: '200000',
      openingNote: '',
    } as PosRegister;

    const { service } = createDeps({
      openShift,
      sales: [
        {
          invoiceStatus: 'NEW',
          paymentMethod: 'cash',
          cashTenderedUsd: '50.0000',
          cashTenderedKhr: '41000.00',
          changeUsd: '0.0000',
          changeKhr: '1000.00',
          additionalPaymentUsd: '60.0000',
          amountPaid: '60.0000',
        },
      ],
    });

    const closed = await service.closeRegister(
      { counted_usd: 148.5, counted_khr: 245000, closing_note: 'End of day count' },
      makeUser('CASHIER', 2, 'Sokha'),
    );

    expect(closed.is_open).toBe(false);
    expect(closed.shift.status).toBe('CLOSED');
    expect(closed.shift.expected_usd).toBe(150);
    expect(closed.shift.expected_khr).toBe(240000);
    expect(closed.shift.variance_usd).toBe(-1.5); // $1.50 short
    expect(closed.shift.variance_khr).toBe(5000); // 5,000 KHR over
  });
});
