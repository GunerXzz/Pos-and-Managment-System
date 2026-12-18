import { computed } from 'vue'
import { useApi } from './useApi'
import { usePosSession } from './usePosSession'
import { usePlatformConfig } from './usePlatformConfig'

export interface RegisterLiveSummary {
  sales_count: number
  cash_sales_usd: number
  cash_sales_khr: number
  khqr_sales_usd: number
  card_sales_usd: number
  cash_refunds_usd: number
  cash_refunds_khr: number
  expected_usd: number
  expected_khr: number
}

export interface RegisterShift {
  id: number
  status: 'OPEN' | 'CLOSED'
  opened_by_id: number | null
  opened_by_name: string
  opened_at: string
  opening_usd: number
  opening_khr: number
  opening_note: string
  closed_by_id: number | null
  closed_by_name: string | null
  closed_at: string | null
  closing_note: string
  sales_count: number
  blind_mode?: boolean
  live_summary?: RegisterLiveSummary | null
  cash_sales_usd?: number
  cash_sales_khr?: number
  khqr_sales_usd?: number
  card_sales_usd?: number
  cash_refunds_usd?: number
  cash_refunds_khr?: number
  counted_usd?: number | null
  counted_khr?: number | null
  expected_usd?: number | null
  expected_khr?: number | null
  variance_usd?: number | null
  variance_khr?: number | null
}

export const useRegister = () => {
  const api = useApi()
  const { currentUser } = usePosSession()
  const { isFeatureEnabled } = usePlatformConfig()

  const isRegisterOpen = useState<boolean>('pos_register_is_open', () => false)
  const currentShift = useState<RegisterShift | null>('pos_register_current_shift', () => null)
  const shiftHistory = useState<RegisterShift[]>('pos_register_history', () => [])
  const registerLoaded = useState<boolean>('pos_register_loaded', () => false)
  const registerLoading = useState<boolean>('pos_register_loading', () => false)

  const canOperateRegister = computed(() =>
    ['ADMIN', 'CASHIER', 'PLATFORM_OWNER'].includes(currentUser.value?.role || '')
  )

  const isRegisterEnforced = computed(() => isFeatureEnabled('pos_register'))

  const fetchCurrentRegister = async () => {
    if (!isFeatureEnabled('pos_register') || !currentUser.value) {
      registerLoaded.value = true
      return { is_open: false, shift: null }
    }

    registerLoading.value = true
    try {
      const res = await api.get<{ is_open: boolean; shift: RegisterShift | null }>('/registers/current')
      isRegisterOpen.value = Boolean(res?.is_open)
      currentShift.value = res?.shift ?? null
      return res
    } catch (error: any) {
      if (error?.statusCode === 403) {
        isRegisterOpen.value = false
        currentShift.value = null
      }
      throw error
    } finally {
      registerLoaded.value = true
      registerLoading.value = false
    }
  }

  const fetchShiftHistory = async () => {
    if (!isFeatureEnabled('pos_register')) {
      shiftHistory.value = []
      return []
    }
    const list = await api.get<RegisterShift[]>('/registers')
    shiftHistory.value = list
    return list
  }

  const openRegister = async (payload: {
    opening_usd: number
    opening_khr: number
    opening_note?: string
  }) => {
    const res = await api.post<{ is_open: boolean; shift: RegisterShift }>('/registers/open', payload)
    isRegisterOpen.value = true
    currentShift.value = res.shift
    registerLoaded.value = true
    return res.shift
  }

  const closeRegister = async (payload: {
    counted_usd: number
    counted_khr: number
    closing_note?: string
  }) => {
    const res = await api.post<{ is_open: boolean; shift: RegisterShift }>('/registers/close', payload)
    isRegisterOpen.value = false
    currentShift.value = null
    registerLoaded.value = true
    return res.shift
  }

  return {
    isRegisterOpen,
    currentShift,
    shiftHistory,
    registerLoaded,
    registerLoading,
    canOperateRegister,
    isRegisterEnforced,
    fetchCurrentRegister,
    fetchShiftHistory,
    openRegister,
    closeRegister
  }
}
