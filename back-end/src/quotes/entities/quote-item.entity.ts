import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Quote } from './quote.entity';

@Entity('quote_items')
export class QuoteItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'quote_id', type: 'integer' })
  quoteId: number;

  @ManyToOne(() => Quote, (quote) => quote.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'quote_id' })
  quote: Quote;

  @Column({ name: 'product_id', type: 'integer', nullable: true })
  productId: number | null;

  @Column({ name: 'product_code', type: 'varchar', length: 64, default: '' })
  productCode: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 32, default: 'm' })
  unit: string;

  @Column({ type: 'numeric', precision: 12, scale: 4, default: 1 })
  quantity: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  price: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 })
  discount: string;

  @Column({ name: 'discount_type', type: 'varchar', length: 16, default: 'percent' })
  discountType: 'percent' | 'fixed';

  @Column({ name: 'net_line_total', type: 'numeric', precision: 12, scale: 2, default: 0 })
  netLineTotal: string;
}
