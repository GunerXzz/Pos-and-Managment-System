import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  In,
  LessThanOrEqual,
  MoreThanOrEqual,
  Repository,
} from 'typeorm';
import { Sale } from '../sales/entities/sale.entity';
import { Quote } from '../quotes/entities/quote.entity';
import { PosRegister } from '../registers/entities/pos-register.entity';
import { StockMovement } from '../adjustments/entities/stock-movement.entity';
import { ActivityLog } from '../audit/entities/activity-log.entity';
import { User } from '../users/entities/user.entity';

export type HistoryCategory =
  | 'all'
  | 'sales'
  | 'quotes'
  | 'registers'
  | 'adjustments'
  | 'settings'
  | 'logins';

export interface HistoryEventItem {
  id: string;
  category: Exclude<HistoryCategory, 'all'>;
  action: string;
  reference: string;
  title: string;
  description: string;
  amount_usd: number | null;
  actor_id: number | null;
  actor_name: string;
  status: string;
  link: string | null;
  timestamp: string;
}

export interface HistoryQueryParams {
  category?: string;
  search?: string;
  from?: string;
  to?: string;
  staff?: string;
  limit?: number;
}

export interface UniversalHistoryResponse {
  items: HistoryEventItem[];
  counts: Record<HistoryCategory, number>;
  staff_options: string[];
  is_scoped_to_self: boolean;
}

const SETTINGS_ACTIONS = [
  'EXCHANGE_RATE_UPDATE',
  'EXCHANGE_RATE_NBC_SYNC',
  'PLATFORM_FEATURES_UPDATED',
  'PLATFORM_BRANDING_UPDATED',
  'PLATFORM_FEATURES_UPDATE',
  'PLATFORM_BRANDING_UPDATE',
  'UPDATE_EXCHANGE_RATE',
];

const LOGIN_ACTIONS = [
  'LOGIN',
  'LOGOUT',
  'USER_LOGIN',
  'USER_LOGOUT',
  'AUTH_LOGIN',
  'AUTH_LOGOUT',
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
];

@Injectable()
export class HistoryService {
  constructor(
    @InjectRepository(Sale) private readonly saleRepo: Repository<Sale>,
    @InjectRepository(Quote) private readonly quoteRepo: Repository<Quote>,
    @InjectRepository(PosRegister)
    private readonly registerRepo: Repository<PosRegister>,
    @InjectRepository(StockMovement)
    private readonly movementRepo: Repository<StockMovement>,
    @InjectRepository(ActivityLog)
    private readonly auditRepo: Repository<ActivityLog>,
  ) {}

  async getUniversalHistory(
    actor: User,
    params: HistoryQueryParams = {},
  ): Promise<UniversalHistoryResponse> {
    const role = actor?.group?.code || '';
    const isCashier = role === 'CASHIER';
    const rawLimit = Number(params.limit) || 150;
    const limit = Math.min(300, Math.max(10, rawLimit));

    const fromTime = params.from ? new Date(`${params.from}T00:00:00+07:00`).getTime() : null;
    const toTime = params.to ? new Date(`${params.to}T23:59:59.999+07:00`).getTime() : null;
    const hasValidFrom = fromTime !== null && !Number.isNaN(fromTime);
    const hasValidTo = toTime !== null && !Number.isNaN(toTime);
    const dateRangeCondition =
      hasValidFrom && hasValidTo
        ? Between(new Date(fromTime!), new Date(toTime!))
        : hasValidFrom
          ? MoreThanOrEqual(new Date(fromTime!))
          : hasValidTo
            ? LessThanOrEqual(new Date(toTime!))
            : undefined;

    const [sales, quotes, registers, adjustments, auditLogs] = await Promise.all([
      this.saleRepo.find({
        where: {
          ...(isCashier ? { cashierId: actor.id } : {}),
          ...(dateRangeCondition ? { createdAt: dateRangeCondition } : {}),
        },
        order: { createdAt: 'DESC' },
        take: 120,
      }),
      this.quoteRepo.find({
        where: {
          ...(isCashier ? { createdById: actor.id } : {}),
          ...(dateRangeCondition ? { createdAt: dateRangeCondition } : {}),
        },
        order: { createdAt: 'DESC' },
        take: 100,
      }),
      this.registerRepo.find({
        where: isCashier
          ? [
              { openedById: actor.id, ...(dateRangeCondition ? { openedAt: dateRangeCondition } : {}) },
              { closedById: actor.id, ...(dateRangeCondition ? { openedAt: dateRangeCondition } : {}) },
            ]
          : dateRangeCondition
            ? { openedAt: dateRangeCondition }
            : {},
        order: { openedAt: 'DESC' },
        take: 80,
      }),
      isCashier
        ? Promise.resolve([] as StockMovement[])
        : this.movementRepo.find({
            where: {
              movementType: In([
                'adjustment_addition',
                'adjustment_damage',
                'adjustment_loss',
                'adjustment_reversal',
              ]),
              ...(dateRangeCondition ? { createdAt: dateRangeCondition } : {}),
            },
            order: { createdAt: 'DESC' },
            take: 100,
          }),
      this.auditRepo.find({
        where: {
          ...(isCashier
            ? { actorId: actor.id, action: In(LOGIN_ACTIONS) }
            : { action: In([...SETTINGS_ACTIONS, ...LOGIN_ACTIONS]) }),
          ...(dateRangeCondition ? { createdAt: dateRangeCondition } : {}),
        },
        order: { createdAt: 'DESC' },
        take: 120,
      }),
    ]);

    const allEvents: HistoryEventItem[] = [];

    // 1. Sales & Returns
    for (const s of sales) {
      const isReturn = s.invoiceStatus === 'RETURN';
      const isExchange = Boolean(s.replacesSaleId);
      const total = Number(s.total || 0);
      allEvents.push({
        id: `sale-${s.id}`,
        category: 'sales',
        action: isReturn ? 'SALE_RETURN' : isExchange ? 'SALE_EXCHANGE' : 'SALE',
        reference: s.referenceNo || `#${s.id}`,
        title: isReturn
          ? `Returned Invoice ${s.referenceNo}`
          : isExchange
            ? `Exchange Invoice ${s.referenceNo}`
            : `Sale ${s.referenceNo}`,
        description: `${s.customerName || 'Walk-in Client'} · ${String(s.paymentMethod || 'cash').toUpperCase()}`,
        amount_usd: total,
        actor_id: s.cashierId ?? null,
        actor_name: s.cashierName || 'Staff',
        status: s.invoiceStatus || 'NEW',
        link: `/sales/detail?id=${s.id}`,
        timestamp: s.createdAt ? s.createdAt.toISOString() : new Date().toISOString(),
      });
    }

    // 2. Quotations
    for (const q of quotes) {
      allEvents.push({
        id: `quote-${q.id}`,
        category: 'quotes',
        action: `QUOTE_${q.status}`,
        reference: q.referenceNo,
        title: `Quotation ${q.referenceNo}`,
        description: `${q.customerName || 'Walk-in Client'}${q.validUntil ? ` · Valid until ${q.validUntil}` : ''}`,
        amount_usd: Number(q.total || 0),
        actor_id: q.createdById ?? null,
        actor_name: q.createdBy || 'Staff',
        status: q.status,
        link: `/print/quote?id=${q.id}`,
        timestamp: q.createdAt ? q.createdAt.toISOString() : new Date().toISOString(),
      });
    }

    // 3. Register Shifts
    for (const r of registers) {
      const isClosed = r.status === 'CLOSED';
      const varianceUsd = r.varianceUsd !== null ? Number(r.varianceUsd) : null;
      const varianceLabel =
        varianceUsd === null
          ? 'Open shift'
          : varianceUsd === 0
            ? 'Balanced ($0.00)'
            : `${varianceUsd > 0 ? '+' : '-'}$${Math.abs(varianceUsd).toFixed(2)}`;
      allEvents.push({
        id: `register-${r.id}`,
        category: 'registers',
        action: isClosed ? 'REGISTER_CLOSED' : 'REGISTER_OPEN',
        reference: `SHIFT #${r.id}`,
        title: isClosed
          ? `Register Shift #${r.id} Closed`
          : `Register Shift #${r.id} Opened`,
        description: isClosed
          ? `Float $${Number(r.openingUsd).toFixed(2)} · ${r.salesCount} orders · Variance ${varianceLabel}`
          : `Opening float $${Number(r.openingUsd).toFixed(2)} / ៛${Math.round(Number(r.openingKhr || 0)).toLocaleString()}`,
        amount_usd: isClosed
          ? Number(r.countedUsd || 0)
          : Number(r.openingUsd || 0),
        actor_id: (isClosed ? r.closedById : r.openedById) ?? null,
        actor_name: (isClosed ? r.closedByName : r.openedByName) || 'Staff',
        status: r.status,
        link: '/registers',
        timestamp: (isClosed && r.closedAt ? r.closedAt : r.openedAt).toISOString(),
      });
    }

    // 4. Stock Adjustments
    for (const m of adjustments) {
      const qty = Number(m.quantity || 0);
      const signedQty = `${qty > 0 ? '+' : ''}${qty} ${m.unit || ''}`.trim();
      const label = m.movementType.replace('adjustment_', '').toUpperCase();
      allEvents.push({
        id: `adj-${m.id}`,
        category: 'adjustments',
        action: m.movementType.toUpperCase(),
        reference: m.referenceNo || `ADJ-${m.id}`,
        title: `Stock ${label} (${signedQty})`,
        description: `${m.product?.name || `Product #${m.productId}`}${m.reason ? ` · ${m.reason}` : ''}`,
        amount_usd: null,
        actor_id: m.actorId ?? null,
        actor_name: m.actorName || 'Admin',
        status: label,
        link: '/adjustments',
        timestamp: m.createdAt ? m.createdAt.toISOString() : new Date().toISOString(),
      });
    }

    // 5. Exchange Rate / Settings & Staff Logins
    for (const log of auditLogs) {
      const isSetting = SETTINGS_ACTIONS.includes(log.action);
      allEvents.push({
        id: `audit-${log.id}`,
        category: isSetting ? 'settings' : 'logins',
        action: log.action,
        reference: log.entityId ? `#${log.entityId}` : log.action,
        title: log.action.replace(/_/g, ' '),
        description: log.description || log.action,
        amount_usd: null,
        actor_id: log.actorId ?? null,
        actor_name: log.userName || 'System',
        status: (log.outcome || 'success').toUpperCase(),
        link: isSetting ? '/platform-admin' : '/activity-logs',
        timestamp: log.createdAt
          ? log.createdAt.toISOString()
          : new Date().toISOString(),
      });
    }

    // Sort newest first
    allEvents.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    // Collect distinct staff names before filtering
    const staffOptions = Array.from(
      new Set(allEvents.map((e) => e.actor_name).filter(Boolean)),
    ).sort();

    // Apply Date, Staff, and Search filters first (so category tab counts reflect active filters!)
    const search = (params.search || '').trim().toLowerCase();
    const staffFilter = (params.staff || '').trim().toLowerCase();

    const baseFiltered = allEvents.filter((ev) => {
      const t = new Date(ev.timestamp).getTime();
      if (hasValidFrom && t < fromTime!) return false;
      if (hasValidTo && t > toTime!) return false;
      if (staffFilter && ev.actor_name.toLowerCase() !== staffFilter) return false;
      if (search) {
        const hay = `${ev.reference} ${ev.title} ${ev.description} ${ev.actor_name} ${ev.status}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const counts: Record<HistoryCategory, number> = {
      all: baseFiltered.length,
      sales: 0,
      quotes: 0,
      registers: 0,
      adjustments: 0,
      settings: 0,
      logins: 0,
    };
    for (const ev of baseFiltered) {
      counts[ev.category] += 1;
    }

    const activeCategory = (params.category || 'all') as HistoryCategory;
    const items =
      activeCategory && activeCategory !== 'all'
        ? baseFiltered.filter((e) => e.category === activeCategory).slice(0, limit)
        : baseFiltered.slice(0, limit);

    return {
      items,
      counts,
      staff_options: staffOptions,
      is_scoped_to_self: isCashier,
    };
  }
}
