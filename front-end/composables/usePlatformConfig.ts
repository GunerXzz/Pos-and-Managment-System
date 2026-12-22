import { computed } from 'vue'
import { useApi } from './useApi'
import { usePosSession } from './usePosSession'

export type FeatureKey =
  | 'reports'
  | 'adjustments'
  | 'returns_exchanges'
  | 'tailoring'
  | 'a5_invoice'
  | 'users_roles'
  | 'activity_logs'
  | 'multi_language'
  | 'pos_register'
  | 'quotations'
  | 'universal_history'

export type PlatformFeatures = Record<FeatureKey, boolean>

export interface PlatformBranding {
  nameEn?: string | null
  nameKm?: string | null
  phone?: string | null
  addressKm?: string | null
  logo?: string | null
  primaryColor?: string | null
  accentColor?: string | null
}

export interface PlatformConfigResponse {
  plan: string
  features: Partial<PlatformFeatures>
  branding?: PlatformBranding | null
}

export const ALL_FEATURE_KEYS: FeatureKey[] = [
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
  'universal_history'
]

export const DEFAULT_PLATFORM_FEATURES: PlatformFeatures = {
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
  universal_history: true
}

let inFlightLoad: Promise<void> | null = null

export const usePlatformConfig = () => {
  const api = useApi()
  const { currentUser } = usePosSession()

  const plan = useState<string>('platform_plan', () => 'enterprise')
  const features = useState<PlatformFeatures>('platform_features', () => ({ ...DEFAULT_PLATFORM_FEATURES }))
  const branding = useState<PlatformBranding>('platform_branding', () => ({}))
  const loaded = useState<boolean>('platform_config_loaded', () => false)

  const applyConfigPayload = (data?: Partial<PlatformConfigResponse> | null) => {
    if (!data) return
    if (typeof data.plan === 'string' && data.plan.trim()) {
      plan.value = data.plan
    }
    if (data.features && typeof data.features === 'object') {
      const merged: PlatformFeatures = { ...DEFAULT_PLATFORM_FEATURES }
      for (const key of ALL_FEATURE_KEYS) {
        if (typeof data.features[key] === 'boolean') {
          merged[key] = data.features[key] as boolean
        }
      }
      features.value = merged
    }
    if (data.branding && typeof data.branding === 'object') {
      branding.value = {
        ...branding.value,
        ...data.branding
      }
    }
  }

  const loadPlatformConfig = async (force = false): Promise<void> => {
    if (!force && loaded.value) return
    if (inFlightLoad && !force) return inFlightLoad

    const task = (async () => {
      try {
        const data = await api.get<PlatformConfigResponse>('/platform/config')
        applyConfigPayload(data)
        loaded.value = true
      } catch {
        // Gracefully fall back to defaults if offline or backend unavailable
      } finally {
        if (inFlightLoad === task) {
          inFlightLoad = null
        }
      }
    })()

    inFlightLoad = task
    return task
  }

  const isFeatureEnabled = (key: FeatureKey): boolean => {
    return features.value[key] !== false
  }

  const isPlatformOwner = computed(() => currentUser.value?.role === 'PLATFORM_OWNER')

  const saveFeatures = async (payload: { plan: string; features: PlatformFeatures }) => {
    const res = await api.put<PlatformConfigResponse>('/platform/features', payload)
    applyConfigPayload(res || payload)
    loaded.value = true
    return res
  }

  const saveBranding = async (payload: PlatformBranding) => {
    const res = await api.put<PlatformConfigResponse | PlatformBranding>('/platform/branding', payload)
    if (res && 'branding' in res && res.branding) {
      applyConfigPayload(res as PlatformConfigResponse)
    } else {
      branding.value = {
        ...branding.value,
        ...payload,
        ...(res && typeof res === 'object' ? (res as PlatformBranding) : {})
      }
    }
    loaded.value = true
    return res
  }

  return {
    plan,
    features,
    branding,
    loaded,
    loadPlatformConfig,
    isFeatureEnabled,
    isPlatformOwner,
    saveFeatures,
    saveBranding
  }
}
