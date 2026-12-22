import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Decimal from 'decimal.js';
import { PosRegister } from './entities/pos-register.entity';
import { OpenRegisterDto, CloseRegisterDto } from './dto/registers.dto';
import { Sale } from '../sales/entities/sale.entity';
import { SaleReturn } from '../sales/entities/sale-return.entity';
import { User } from '../users/entities/user.entity';
import { AuditService } from '../audit/audit.service';

export interface ShiftMetrics {
  sales_count: number;
  cash_sales_usd: number;
  cash_sales_khr: number;
  khqr_sales_usd: number;
  card_sales_usd: number;
  cash_refunds_usd: number;
  cash_refunds_khr: number;
  expected_usd: number;
  expected_khr: number;
}

export interface SerializedRegisterShift {
  id: number;
  status: 'OPEN' | 'CLOSED';
  opened_by_id: number | null;
  opened_by_name: string;
  opened_at: Date;
  opening_usd: number;
  opening_khr: number;
  opening_note: string;
  closed_by_id: number | null;
  closed_by_name: string | null;
  closed_at: Date | null;
  closing_note: string;
  sales_count: number;
  blind_mode?: boolean;
  live_summary?: ShiftMetrics | null;
  cash_sales_usd?: number;
  cash_sales_khr?: number;
  khqr_sales_usd?: number;
  card_sales_usd?: number;
  cash_refunds_usd?: number;
  cash_refunds_khr?: number;
  counted_usd?: number | null;
  counted_khr?: number | null;
  expected_usd?: number | null;
  expected_khr?: number | null;
  variance_usd?: number | null;
  variance_khr?: number | null;
}

@Injectable()
export class RegistersService {
  constructor(
    @InjectRepository(PosRegister)
    private readonly registerRepo: Repository<PosRegister>,
    @InjectRepository(Sale)
    private readonly saleRepo: Repository<Sale>,
    @InjectRepository(SaleReturn)
    private readonly returnRepo: Repository<SaleReturn>,
    private readonly auditService: AuditService,
  ) {}

  private canViewLiveTotals(actor?: User): boolean {
    const role = actor?.group?.code;
    return role === 'ADMIN' || role === 'PLATFORM_OWNER';
  }

  async getOpenShift(): Promise<PosRegister | null> {
    return this.registerRepo.findOne({
      where: { status: 'OPEN' },
      order: { openedAt: 'DESC' },
    });
  }

  async computeShiftMetrics(
    shift: PosRegister,
    endTime: Date = new Date(),
  ): Promise<ShiftMetrics> {
    const sales = await this.saleRepo
      .createQueryBuilder('s')
      .where('s.createdAt >= :start', { start: shift.openedAt })
      .andWhere('s.createdAt <= :end', { end: endTime })
      .getMany();

    const returns = await this.returnRepo
      .createQueryBuilder('r')
      .where('r.createdAt >= :start', { start: shift.openedAt })
      .andWhere('r.createdAt <= :end', { end: endTime })
      .getMany();

    let salesCount = 0;
    let cashNetUsd = new Decimal(0);
    let cashNetKhr = new Decimal(0);
    let khqrSalesUsd = new Decimal(0);
    let cardSalesUsd = new Decimal(0);

    for (const s of sales) {
      if ((s.invoiceStatus || 'NEW') === 'NEW') {
        salesCount += 1;
      }

      const method = (s.paymentMethod || 'cash').toLowerCase();
      const collectedUsd = new Decimal(
        s.additionalPaymentUsd !== undefined && s.additionalPaymentUsd !== null
          ? s.additionalPaymentUsd
          : s.amountPaid || 0,
      );

      if (method === 'cash') {
        const tenderedUsd = new Decimal(s.cashTenderedUsd || 0);
        const tenderedKhr = new Decimal(s.cashTenderedKhr || 0);
        const changeUsd = new Decimal(s.changeUsd || 0);
        const changeKhr = new Decimal(s.changeKhr || 0);

        if (tenderedUsd.gt(0) || tenderedKhr.gt(0)) {
          cashNetUsd = cashNetUsd.plus(tenderedUsd).minus(changeUsd);
          cashNetKhr = cashNetKhr.plus(tenderedKhr).minus(changeKhr);
        } else {
          cashNetUsd = cashNetUsd.plus(collectedUsd);
        }
      } else if (method === 'khqr') {
        khqrSalesUsd = khqrSalesUsd.plus(collectedUsd);
      } else {
        cardSalesUsd = cardSalesUsd.plus(collectedUsd);
      }
    }

    let cashRefundsUsd = new Decimal(0);
    let cashRefundsKhr = new Decimal(0);

    for (const r of returns) {
      if ((r.payoutCurrency || 'USD').toUpperCase() === 'KHR') {
        cashRefundsKhr = cashRefundsKhr.plus(r.payoutAmount || 0);
      } else {
        cashRefundsUsd = cashRefundsUsd.plus(r.payoutAmount || r.totalRefund || 0);
      }
    }

    const expectedUsd = new Decimal(shift.openingUsd || 0)
      .plus(cashNetUsd)
      .minus(cashRefundsUsd);
    const expectedKhr = new Decimal(shift.openingKhr || 0)
      .plus(cashNetKhr)
      .minus(cashRefundsKhr);

    return {
      sales_count: salesCount,
      cash_sales_usd: Number(cashNetUsd.toFixed(2)),
      cash_sales_khr: Number(cashNetKhr.toFixed(0)),
      khqr_sales_usd: Number(khqrSalesUsd.toFixed(2)),
      card_sales_usd: Number(cardSalesUsd.toFixed(2)),
      cash_refunds_usd: Number(cashRefundsUsd.toFixed(2)),
      cash_refunds_khr: Number(cashRefundsKhr.toFixed(0)),
      expected_usd: Number(expectedUsd.toFixed(2)),
      expected_khr: Number(expectedKhr.toFixed(0)),
    };
  }

  private serializeShift(
    shift: PosRegister,
    options: { includeExpected: boolean; live?: ShiftMetrics | null },
  ): SerializedRegisterShift {
    const isOpen = shift.status === 'OPEN';
    const base = {
      id: shift.id,
      status: shift.status,
      opened_by_id: shift.openedById,
      opened_by_name: shift.openedByName,
      opened_at: shift.openedAt,
      opening_usd: Number(shift.openingUsd || 0),
      opening_khr: Number(shift.openingKhr || 0),
      opening_note: shift.openingNote || '',
      closed_by_id: shift.closedById,
      closed_by_name: shift.closedByName,
      closed_at: shift.closedAt,
      closing_note: shift.closingNote || '',
    };

    if (!isOpen) {
      return {
        ...base,
        sales_count: shift.salesCount,
        cash_sales_usd: Number(shift.cashSalesUsd || 0),
        cash_sales_khr: Number(shift.cashSalesKhr || 0),
        khqr_sales_usd: Number(shift.khqrSalesUsd || 0),
        card_sales_usd: Number(shift.cardSalesUsd || 0),
        cash_refunds_usd: Number(shift.cashRefundsUsd || 0),
        cash_refunds_khr: Number(shift.cashRefundsKhr || 0),
        counted_usd: shift.countedUsd !== null ? Number(shift.countedUsd) : null,
        counted_khr: shift.countedKhr !== null ? Number(shift.countedKhr) : null,
        expected_usd: shift.expectedUsd !== null ? Number(shift.expectedUsd) : null,
        expected_khr: shift.expectedKhr !== null ? Number(shift.expectedKhr) : null,
        variance_usd: shift.varianceUsd !== null ? Number(shift.varianceUsd) : null,
        variance_khr: shift.varianceKhr !== null ? Number(shift.varianceKhr) : null,
      };
    }

    // Open shift: enforce true Blind Close for Cashiers (hide expected totals until closed)
    if (options.includeExpected && options.live) {
      return {
        ...base,
        blind_mode: false,
        sales_count: options.live.sales_count,
        live_summary: options.live,
      };
    }

    return {
      ...base,
      blind_mode: true,
      sales_count: options.live?.sales_count ?? 0,
      live_summary: null,
    };
  }

  async getCurrentStatus(actor: User) {
    const openShift = await this.getOpenShift();
    if (!openShift) {
      return { is_open: false, shift: null };
    }

    const live = await this.computeShiftMetrics(openShift);
    return {
      is_open: true,
      shift: this.serializeShift(openShift, {
        includeExpected: this.canViewLiveTotals(actor),
        live,
      }),
    };
  }

  async listHistory(actor: User) {
    const shifts = await this.registerRepo.find({
      order: { openedAt: 'DESC' },
      take: 100,
    });
    const includeExpected = this.canViewLiveTotals(actor);

    const results: SerializedRegisterShift[] = [];
    for (const shift of shifts) {
      const live = shift.status === 'OPEN' ? await this.computeShiftMetrics(shift) : null;
      results.push(this.serializeShift(shift, { includeExpected, live }));
    }
    return results;
  }

  async openRegister(dto: OpenRegisterDto, actor: User) {
    const existing = await this.getOpenShift();
    if (existing) {
      throw new ConflictException({
        statusCode: 409,
        code: 'REGISTER_ALREADY_OPEN',
        message: `Register shift #${existing.id} is already open (opened by ${existing.openedByName}).`,
      });
    }

    const openingUsd = new Decimal(dto.opening_usd || 0);
    const openingKhr = new Decimal(dto.opening_khr || 0);
    if (openingUsd.isNegative() || openingKhr.isNegative()) {
      throw new BadRequestException('Opening float cannot be negative.');
    }

    const entity = this.registerRepo.create({
      status: 'OPEN',
      openedById: actor.id,
      openedByName: actor.name || actor.username,
      openingUsd: openingUsd.toFixed(2),
      openingKhr: openingKhr.toFixed(0),
      openingNote: (dto.opening_note || '').trim(),
    });

    let saved: PosRegister;
    try {
      saved = await this.registerRepo.save(entity);
    } catch (error: any) {
      if (error?.code === '23505' || error?.driverError?.code === '23505') {
        throw new ConflictException({
          statusCode: 409,
          code: 'REGISTER_ALREADY_OPEN',
          message: 'A daily cash register shift is already open.',
        });
      }
      throw error;
    }

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name || actor.username,
      actorRole: actor.group?.code ?? null,
      action: 'REGISTER_OPEN',
      entityType: 'pos_register',
      entityId: String(saved.id),
      description: `Opened daily register shift #${saved.id} with float $${saved.openingUsd} / ៛${saved.openingKhr}`,
      metadata: {
        opening_usd: Number(saved.openingUsd),
        opening_khr: Number(saved.openingKhr),
      },
    });

    const live = await this.computeShiftMetrics(saved);
    return {
      is_open: true,
      shift: this.serializeShift(saved, {
        includeExpected: this.canViewLiveTotals(actor),
        live,
      }),
    };
  }

  async closeRegister(dto: CloseRegisterDto, actor: User) {
    const countedUsd = new Decimal(dto.counted_usd || 0);
    const countedKhr = new Decimal(dto.counted_khr || 0);
    if (countedUsd.isNegative() || countedKhr.isNegative()) {
      throw new BadRequestException('Counted drawer cash cannot be negative.');
    }

    const executeClose = async (
      findOpen: () => Promise<PosRegister | null>,
      saveShift: (shift: PosRegister) => Promise<PosRegister>,
    ) => {
      const openShift = await findOpen();
      if (!openShift) {
        throw new ConflictException({
          statusCode: 409,
          code: 'REGISTER_NOT_OPEN',
          message: 'No open cash register shift found.',
        });
      }

      const closedAt = new Date();
      const metrics = await this.computeShiftMetrics(openShift, closedAt);

      const expectedUsd = new Decimal(metrics.expected_usd);
      const expectedKhr = new Decimal(metrics.expected_khr);
      const varianceUsd = countedUsd.minus(expectedUsd);
      const varianceKhr = countedKhr.minus(expectedKhr);

      openShift.status = 'CLOSED';
      openShift.closedById = actor.id;
      openShift.closedByName = actor.name || actor.username;
      openShift.closedAt = closedAt;
      openShift.countedUsd = countedUsd.toFixed(2);
      openShift.countedKhr = countedKhr.toFixed(0);
      openShift.expectedUsd = expectedUsd.toFixed(2);
      openShift.expectedKhr = expectedKhr.toFixed(0);
      openShift.varianceUsd = varianceUsd.toFixed(2);
      openShift.varianceKhr = varianceKhr.toFixed(0);
      openShift.cashSalesUsd = new Decimal(metrics.cash_sales_usd).toFixed(2);
      openShift.cashSalesKhr = new Decimal(metrics.cash_sales_khr).toFixed(0);
      openShift.khqrSalesUsd = new Decimal(metrics.khqr_sales_usd).toFixed(2);
      openShift.cardSalesUsd = new Decimal(metrics.card_sales_usd).toFixed(2);
      openShift.cashRefundsUsd = new Decimal(metrics.cash_refunds_usd).toFixed(2);
      openShift.cashRefundsKhr = new Decimal(metrics.cash_refunds_khr).toFixed(0);
      openShift.salesCount = metrics.sales_count;
      openShift.closingNote = (dto.closing_note || '').trim();

      return saveShift(openShift);
    };

    const saved = this.registerRepo.manager?.transaction
      ? await this.registerRepo.manager.transaction((manager) =>
          executeClose(
            () =>
              manager.findOne(PosRegister, {
                where: { status: 'OPEN' },
                order: { openedAt: 'DESC' },
                lock: { mode: 'pessimistic_write' },
              }),
            (shift) => manager.save(PosRegister, shift),
          ),
        )
      : await executeClose(
          () => this.getOpenShift(),
          (shift) => this.registerRepo.save(shift),
        );

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name || actor.username,
      actorRole: actor.group?.code ?? null,
      action: 'REGISTER_CLOSE',
      entityType: 'pos_register',
      entityId: String(saved.id),
      description: `Closed register shift #${saved.id} (Variance: $${saved.varianceUsd} / ៛${saved.varianceKhr})`,
      metadata: {
        counted_usd: Number(saved.countedUsd),
        counted_khr: Number(saved.countedKhr),
        expected_usd: Number(saved.expectedUsd),
        expected_khr: Number(saved.expectedKhr),
        variance_usd: Number(saved.varianceUsd),
        variance_khr: Number(saved.varianceKhr),
        sales_count: saved.salesCount,
      },
    });

    return {
      is_open: false,
      shift: this.serializeShift(saved, { includeExpected: true }),
    };
  }
}
