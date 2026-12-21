import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

export type ExchangeRateMode = 'manual' | 'nbc';

@Entity('exchange_rate_settings')
export class ExchangeRateSetting {
  @PrimaryColumn({ type: 'integer', default: 1 })
  id: number;

  @Column({ type: 'varchar', length: 16, default: 'manual' })
  mode: ExchangeRateMode;

  @Column({ name: 'manual_rate', type: 'numeric', precision: 10, scale: 2, default: 4100 })
  manualRate: string;

  @Column({ name: 'nbc_rate', type: 'numeric', precision: 10, scale: 2, nullable: true })
  nbcRate: string | null;

  @Column({ name: 'nbc_source_date', type: 'varchar', length: 32, nullable: true })
  nbcSourceDate: string | null;

  @Column({ name: 'nbc_synced_at', type: 'timestamptz', nullable: true })
  nbcSyncedAt: Date | null;

  @Column({ name: 'updated_by', type: 'varchar', length: 120, nullable: true })
  updatedBy: string | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
