import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('pos_registers')
export class PosRegister {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 16, default: 'OPEN' })
  status: 'OPEN' | 'CLOSED';

  @Column({ name: 'opened_by_id', type: 'int', nullable: true })
  openedById: number | null;

  @Column({ name: 'opened_by_name', type: 'varchar' })
  openedByName: string;

  @CreateDateColumn({ name: 'opened_at', type: 'timestamptz' })
  openedAt: Date;

  @Column({ name: 'opening_usd', type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  openingUsd: string;

  @Column({ name: 'opening_khr', type: 'decimal', precision: 14, scale: 0, default: '0' })
  openingKhr: string;

  @Column({ name: 'opening_note', type: 'text', default: '' })
  openingNote: string;

  @Column({ name: 'closed_by_id', type: 'int', nullable: true })
  closedById: number | null;

  @Column({ name: 'closed_by_name', type: 'varchar', nullable: true })
  closedByName: string | null;

  @Column({ name: 'closed_at', type: 'timestamptz', nullable: true })
  closedAt: Date | null;

  @Column({ name: 'counted_usd', type: 'decimal', precision: 12, scale: 2, nullable: true })
  countedUsd: string | null;

  @Column({ name: 'counted_khr', type: 'decimal', precision: 14, scale: 0, nullable: true })
  countedKhr: string | null;

  @Column({ name: 'expected_usd', type: 'decimal', precision: 12, scale: 2, nullable: true })
  expectedUsd: string | null;

  @Column({ name: 'expected_khr', type: 'decimal', precision: 14, scale: 0, nullable: true })
  expectedKhr: string | null;

  @Column({ name: 'variance_usd', type: 'decimal', precision: 12, scale: 2, nullable: true })
  varianceUsd: string | null;

  @Column({ name: 'variance_khr', type: 'decimal', precision: 14, scale: 0, nullable: true })
  varianceKhr: string | null;

  @Column({ name: 'cash_sales_usd', type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  cashSalesUsd: string;

  @Column({ name: 'cash_sales_khr', type: 'decimal', precision: 14, scale: 0, default: '0' })
  cashSalesKhr: string;

  @Column({ name: 'khqr_sales_usd', type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  khqrSalesUsd: string;

  @Column({ name: 'card_sales_usd', type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  cardSalesUsd: string;

  @Column({ name: 'cash_refunds_usd', type: 'decimal', precision: 12, scale: 2, default: '0.00' })
  cashRefundsUsd: string;

  @Column({ name: 'cash_refunds_khr', type: 'decimal', precision: 14, scale: 0, default: '0' })
  cashRefundsKhr: string;

  @Column({ name: 'sales_count', type: 'int', default: 0 })
  salesCount: number;

  @Column({ name: 'closing_note', type: 'text', default: '' })
  closingNote: string;
}
