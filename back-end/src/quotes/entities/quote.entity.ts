import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { QuoteItem } from './quote-item.entity';

export type QuoteStatus =
  | 'DRAFT'
  | 'SENT'
  | 'ACCEPTED'
  | 'CONVERTED'
  | 'CANCELLED';

@Entity('quotes')
export class Quote {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'reference_no', type: 'varchar', length: 32, unique: true })
  referenceNo: string;

  @Column({ type: 'varchar', length: 20, default: 'DRAFT' })
  status: QuoteStatus;

  @Column({ name: 'customer_name', type: 'varchar', length: 160, default: 'Walk-in Client' })
  customerName: string;

  @Column({ name: 'customer_phone', type: 'varchar', length: 64, default: '' })
  customerPhone: string;

  @Column({ name: 'customer_address', type: 'varchar', length: 255, default: '' })
  customerAddress: string;

  @Column({ name: 'valid_until', type: 'varchar', length: 20, nullable: true })
  validUntil: string | null;

  @Column({ type: 'text', default: '' })
  notes: string;

  @Column({ name: 'exchange_rate', type: 'numeric', precision: 10, scale: 2, default: 4100 })
  exchangeRate: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  subtotal: string;

  @Column({ name: 'item_discounts', type: 'numeric', precision: 12, scale: 2, default: 0 })
  itemDiscounts: string;

  @Column({ name: 'global_discount', type: 'numeric', precision: 12, scale: 2, default: 0 })
  globalDiscount: string;

  @Column({ name: 'global_discount_type', type: 'varchar', length: 16, default: 'percent' })
  globalDiscountType: 'percent' | 'fixed';

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  total: string;

  @Column({ name: 'total_khr', type: 'numeric', precision: 14, scale: 0, default: 0 })
  totalKhr: string;

  @Column({ name: 'created_by_id', type: 'integer', nullable: true })
  createdById: number | null;

  @Column({ name: 'created_by', type: 'varchar', length: 120, default: 'Staff' })
  createdBy: string;

  @Column({ name: 'converted_sale_id', type: 'integer', nullable: true })
  convertedSaleId: number | null;

  @OneToMany(() => QuoteItem, (item) => item.quote, { cascade: true, eager: true })
  items: QuoteItem[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
