import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ExchangeRateMode,
  ExchangeRateSetting,
} from './entities/exchange-rate-setting.entity';
import { UpdateExchangeRateDto } from './dto/exchange-rate.dto';
import { AuditService } from '../audit/audit.service';
import { User } from '../users/entities/user.entity';

export const FIXED_EXCHANGE_RATE = 4100;
export const MIN_EXCHANGE_RATE = 3500;
export const MAX_EXCHANGE_RATE = 5000;
const NBC_EXCHANGE_URL =
  'https://www.nbc.gov.kh/english/economic_research/exchange_rate.php';

export interface ExchangeRateResponse {
  exchange_rate: number;
  mode: ExchangeRateMode;
  manual_rate: number;
  nbc_rate: number | null;
  nbc_source_date: string | null;
  nbc_synced_at: string | null;
  updated_by: string | null;
  updated_at: string;
  fixed: boolean;
}

/**
 * Extract the official National Bank of Cambodia (NBC) USD -> KHR rate
 * from the official nbc.gov.kh exchange rate HTML page.
 */
export function parseNbcUsdRateFromHtml(html: string): {
  rate: number;
  sourceDate: string | null;
} | null {
  if (!html) return null;

  // Try matching official NBC table row for USD / US Dollar / USD/KHR
  const patterns = [
    /Official\s+Exchange\s+Rate[\s\S]{0,400}?([0-9],[0-9]{3}(?:\.[0-9]+)?|[345][0-9]{3}(?:\.[0-9]+)?)/i,
    /US\s*Dollar[\s\S]{0,250}?<td[^>]*>\s*([0-9],[0-9]{3}(?:\.[0-9]+)?|[345][0-9]{3}(?:\.[0-9]+)?)\s*<\/td>/i,
    /USD\s*\/\s*KHR[\s\S]{0,200}?([0-9],[0-9]{3}(?:\.[0-9]+)?|[345][0-9]{3}(?:\.[0-9]+)?)/i,
    /<td[^>]*>\s*USD\s*<\/td>[\s\S]{0,180}?<td[^>]*>\s*([0-9],[0-9]{3}(?:\.[0-9]+)?|[345][0-9]{3}(?:\.[0-9]+)?)\s*<\/td>/i,
  ];

  let rate: number | null = null;
  for (const regex of patterns) {
    const match = html.match(regex);
    if (match?.[1]) {
      const parsed = Number(match[1].replace(/,/g, ''));
      if (
        Number.isFinite(parsed) &&
        parsed >= MIN_EXCHANGE_RATE &&
        parsed <= MAX_EXCHANGE_RATE
      ) {
        rate = Math.round(parsed);
        break;
      }
    }
  }

  if (rate === null) return null;

  const dateMatch = html.match(
    /(\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/,
  );
  return {
    rate,
    sourceDate: dateMatch?.[1] ?? null,
  };
}

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(ExchangeRateSetting)
    private readonly repo: Repository<ExchangeRateSetting>,
    private readonly auditService: AuditService,
  ) {}

  private async getOrCreateSetting(): Promise<ExchangeRateSetting> {
    let row = await this.repo.findOne({ where: { id: 1 } });
    if (!row) {
      row = this.repo.create({
        id: 1,
        mode: 'manual',
        manualRate: String(FIXED_EXCHANGE_RATE),
        nbcRate: null,
        nbcSourceDate: null,
        nbcSyncedAt: null,
        updatedBy: null,
      });
      row = await this.repo.save(row);
    }
    return row;
  }

  private serialize(row: ExchangeRateSetting): ExchangeRateResponse {
    const manualRate = Number(row.manualRate) || FIXED_EXCHANGE_RATE;
    const nbcRate = row.nbcRate !== null ? Number(row.nbcRate) : null;
    const activeRate =
      row.mode === 'nbc' && nbcRate !== null ? nbcRate : manualRate;

    return {
      exchange_rate: activeRate,
      mode: row.mode,
      manual_rate: manualRate,
      nbc_rate: nbcRate,
      nbc_source_date: row.nbcSourceDate,
      nbc_synced_at: row.nbcSyncedAt ? row.nbcSyncedAt.toISOString() : null,
      updated_by: row.updatedBy,
      updated_at: row.updatedAt
        ? row.updatedAt.toISOString()
        : new Date().toISOString(),
      fixed: false,
    };
  }

  async getExchangeRate(): Promise<ExchangeRateResponse> {
    const row = await this.getOrCreateSetting();
    return this.serialize(row);
  }

  async getActiveRateValue(): Promise<number> {
    const res = await this.getExchangeRate();
    return res.exchange_rate;
  }

  async fetchLiveNbcRate(): Promise<{ rate: number; sourceDate: string }> {
    try {
      const response = await fetch(NBC_EXCHANGE_URL, {
        method: 'GET',
        headers: {
          'User-Agent': 'PidanKhmerSilkPOS/1.0',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!response.ok) {
        throw new Error(`NBC returned HTTP ${response.status}`);
      }

      const html = await response.text();
      const parsed = parseNbcUsdRateFromHtml(html);
      if (!parsed) {
        throw new Error('Could not parse USD/KHR rate from NBC page');
      }

      const todayPhnomPenh = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Phnom_Penh',
      }).format(new Date());

      return {
        rate: parsed.rate,
        sourceDate: parsed.sourceDate || todayPhnomPenh,
      };
    } catch (error: any) {
      throw new ServiceUnavailableException(
        `Could not reach National Bank of Cambodia (nbc.gov.kh): ${error?.message || 'network unavailable'}. You can switch to Manual mode or try syncing again shortly.`,
      );
    }
  }

  async syncNbcRate(
    actor: User,
    activateNbcMode = false,
  ): Promise<ExchangeRateResponse> {
    const row = await this.getOrCreateSetting();
    const live = await this.fetchLiveNbcRate();

    row.nbcRate = String(live.rate);
    row.nbcSourceDate = live.sourceDate;
    row.nbcSyncedAt = new Date();
    if (activateNbcMode) {
      row.mode = 'nbc';
    }
    row.updatedBy = actor.name || actor.username;
    const saved = await this.repo.save(row);

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name || actor.username,
      actorRole: actor.group?.code ?? null,
      action: 'EXCHANGE_RATE_NBC_SYNC',
      entityType: 'exchange_rate_settings',
      entityId: '1',
      description: `Synced official NBC USD/KHR rate: ៛${live.rate} (mode: ${saved.mode})`,
      metadata: {
        nbc_rate: live.rate,
        nbc_source_date: live.sourceDate,
        mode: saved.mode,
      },
    });

    return this.serialize(saved);
  }

  async updateExchangeRate(
    dto: UpdateExchangeRateDto,
    actor: User,
  ): Promise<ExchangeRateResponse> {
    const row = await this.getOrCreateSetting();
    const requestedRate = dto.manual_rate ?? dto.exchange_rate;

    if (requestedRate !== undefined) {
      if (
        !Number.isFinite(requestedRate) ||
        requestedRate < MIN_EXCHANGE_RATE ||
        requestedRate > MAX_EXCHANGE_RATE
      ) {
        throw new BadRequestException(
          `Exchange rate must be between ${MIN_EXCHANGE_RATE} and ${MAX_EXCHANGE_RATE} KHR per USD.`,
        );
      }
      row.manualRate = String(requestedRate);
    }

    if (dto.mode) {
      row.mode = dto.mode;
    } else if (requestedRate !== undefined) {
      row.mode = 'manual';
    }

    if (row.mode === 'nbc' && row.nbcRate === null) {
      const live = await this.fetchLiveNbcRate();
      row.nbcRate = String(live.rate);
      row.nbcSourceDate = live.sourceDate;
      row.nbcSyncedAt = new Date();
    }

    row.updatedBy = actor.name || actor.username;
    const saved = await this.repo.save(row);
    const serialized = this.serialize(saved);

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name || actor.username,
      actorRole: actor.group?.code ?? null,
      action: 'EXCHANGE_RATE_UPDATE',
      entityType: 'exchange_rate_settings',
      entityId: '1',
      description: `Updated store exchange rate to ៛${serialized.exchange_rate} (mode: ${serialized.mode})`,
      metadata: {
        mode: serialized.mode,
        exchange_rate: serialized.exchange_rate,
        manual_rate: serialized.manual_rate,
        nbc_rate: serialized.nbc_rate,
      },
    });

    return serialized;
  }
}
