import { computed } from 'vue'

export const useGlobalSearch = () => {
  const searchQuery = useState<string>('globalSearchQuery', () => '')
  const route = useRoute()
  const { t } = useI18n()

  const placeholder = computed(() => {
    const path = route.path
    if (path === '/dashboard' || path === '/') return t('global_search.dashboard')
    if (path.startsWith('/inventory')) return t('global_search.inventory')
    if (path.startsWith('/sales')) return t('global_search.sales')
    if (path.startsWith('/quotes')) return t('global_search.quotes')
    if (path.startsWith('/registers')) return t('global_search.registers')
    if (path.startsWith('/history')) return t('global_search.history')
    if (path.startsWith('/reports')) return t('global_search.reports')
    if (path.startsWith('/users')) return t('global_search.users')
    if (path.startsWith('/groups')) return t('global_search.groups')
    if (path.startsWith('/activity-logs')) return t('global_search.activity_logs')
    if (path.startsWith('/categories')) return t('global_search.categories')
    if (path.startsWith('/colors')) return t('global_search.colors')
    if (path.startsWith('/units')) return t('global_search.units')
    if (path.startsWith('/adjustments')) return t('global_search.adjustments')
    return t('global_search.default')
  })

  const clear = () => {
    searchQuery.value = ''
  }

  return {
    searchQuery,
    placeholder,
    clear
  }
}
