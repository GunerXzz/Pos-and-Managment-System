import { BadRequestException } from '@nestjs/common';
import {
  SettingsService,
  parseNbcUsdRateFromHtml,
} from './settings.service';

describe('SettingsService (Dual-Mode NBC & Manual Exchange Rate)', () => {
  const adminActor = {
    id: 1,
    username: 'admin',
    name: 'Admin User',
    group: { code: 'ADMIN' },
  } as any;

  function buildService(initial?: any) {
    let row = initial ?? {
      id: 1,
      mode: 'manual',
      manualRate: '4100.00',
      nbcRate: null,
      nbcSourceDate: null,
      nbcSyncedAt: null,
      updatedBy: null,
      updatedAt: new Date('2026-12-21T03:00:00.000Z'),
    };

    const repo = {
      findOne: jest.fn(async () => row),
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async (entity) => {
        row = { ...entity, updatedAt: new Date('2026-12-21T04:00:00.000Z') };
        return row;
      }),
    };
    const auditService = { log: jest.fn(async () => undefined) };
    const service = new SettingsService(repo as any, auditService as any);
    return { service, repo, auditService };
  }

  it('parses the exact official USD/KHR rate from NBC HTML', () => {
    const sampleHtml = `
      <table>
        <tr><td>Official Exchange Rate</td><td>21 Dec 2026</td></tr>
        <tr><td>US Dollar</td><td>USD</td><td>4,012</td></tr>
      </table>
    `;
    const parsed = parseNbcUsdRateFromHtml(sampleHtml);
    expect(parsed).toEqual({ rate: 4012, sourceDate: '21 Dec 2026' });
  });

  it('updates manual custom rate within 3,500-5,000 and rejects out-of-range values', async () => {
    const { service, auditService } = buildService();
    const updated = await service.updateExchangeRate(
      { mode: 'manual', manual_rate: 4050 },
      adminActor,
    );
    expect(updated.mode).toBe('manual');
    expect(updated.exchange_rate).toBe(4050);
    expect(auditService.log).toHaveBeenCalled();

    await expect(
      service.updateExchangeRate({ mode: 'manual', manual_rate: 2000 }, adminActor),
    ).rejects.toThrow(BadRequestException);
  });

  it('switches to exact NBC rate when synced and falls back cleanly on mode toggle', async () => {
    const { service } = buildService();
    jest
      .spyOn(service, 'fetchLiveNbcRate')
      .mockResolvedValue({ rate: 4012, sourceDate: '2026-12-21' });

    const synced = await service.syncNbcRate(adminActor, true);
    expect(synced.mode).toBe('nbc');
    expect(synced.exchange_rate).toBe(4012);
    expect(synced.nbc_rate).toBe(4012);
    expect(synced.manual_rate).toBe(4100);

    const backToManual = await service.updateExchangeRate(
      { mode: 'manual' },
      adminActor,
    );
    expect(backToManual.mode).toBe('manual');
    expect(backToManual.exchange_rate).toBe(4100);
    expect(backToManual.nbc_rate).toBe(4012);
  });
});
