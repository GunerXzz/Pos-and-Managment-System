export const FEATURE_KEYS = [
  'reports',
  'adjustments',
  'returns_exchanges',
  'tailoring',
  'a5_invoice',
  'users_roles',
  'activity_logs',
  'multi_language',
  'pos_register',
  'quotations',
  'universal_history',
] as const;

export type FeatureKey = (typeof FEATURE_KEYS)[number];

export const PLATFORM_PLANS = [
  'starter',
  'pro',
  'enterprise',
  'custom',
] as const;

export type PlatformPlan = (typeof PLATFORM_PLANS)[number];

export interface BrandingConfig {
  nameEn: string | null;
  nameKm: string | null;
  phone: string | null;
  addressKm: string | null;
  logo: string | null;
  primaryColor: string | null;
  accentColor: string | null;
}

export interface PlatformConfigResponse {
  plan: PlatformPlan;
  features: Record<FeatureKey, boolean>;
  branding: BrandingConfig;
}

export const DEFAULT_PLAN: PlatformPlan = 'enterprise';

export const DEFAULT_FEATURES: Record<FeatureKey, boolean> = {
  reports: true,
  adjustments: true,
  returns_exchanges: true,
  tailoring: true,
  a5_invoice: true,
  users_roles: true,
  activity_logs: true,
  multi_language: true,
  pos_register: true,
  quotations: true,
  universal_history: true,
};

export const DEFAULT_BRANDING: BrandingConfig = {
  nameEn: null,
  nameKm: null,
  phone: null,
  addressKm: null,
  logo: null,
  primaryColor: null,
  accentColor: null,
};
