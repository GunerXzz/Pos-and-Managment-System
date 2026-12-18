import { computed } from 'vue'

export const useGlobalSearch = () => {
  const searchQuery = useState<string>('globalSearchQuery', () => '')
  const route = useRoute()

  const placeholder = computed(() => {
    const path = route.path
    if (path === '/dashboard' || path === '/') {
      return 'Search metrics, SKUs...'
    }
    if (path.startsWith('/inventory')) {
      return 'Search fabrics, SKU...'
    }
    if (path.startsWith('/sales')) {
      return 'Search invoices, clients...'
    }
    if (path.startsWith('/reports')) {
      return 'Search reports...'
    }
    if (path.startsWith('/users')) {
      return 'Search staff, roles...'
    }
    if (path.startsWith('/groups')) {
      return 'Search role groups...'
    }
    if (path.startsWith('/activity-logs')) {
      return 'Search audit logs...'
    }
    if (path.startsWith('/categories')) {
      return 'Search categories...'
    }
    if (path.startsWith('/colors')) {
      return 'Search colors, hex...'
    }
    if (path.startsWith('/units')) {
      return 'Search units...'
    }
    if (path.startsWith('/adjustments')) {
      return 'Search adjustments...'
    }
    return 'Search fabrics, invoices...'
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
