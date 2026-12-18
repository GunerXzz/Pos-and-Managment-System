import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import {
  BrandingConfig,
  DEFAULT_BRANDING,
  DEFAULT_FEATURES,
  DEFAULT_PLAN,
  FeatureKey,
  PlatformPlan,
} from '../platform.types';

@Entity('platform_settings')
export class PlatformSetting {
  @PrimaryColumn({ type: 'int', default: 1 })
  id: number;

  @Column({ type: 'varchar', length: 32, default: DEFAULT_PLAN })
  plan: PlatformPlan;

  @Column({ type: 'jsonb', default: () => `'${JSON.stringify(DEFAULT_FEATURES)}'::jsonb` })
  features: Record<FeatureKey, boolean>;

  @Column({ type: 'jsonb', default: () => `'${JSON.stringify(DEFAULT_BRANDING)}'::jsonb` })
  branding: BrandingConfig;

  @Column({ name: 'updated_by', type: 'int', nullable: true })
  updatedBy: number | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
