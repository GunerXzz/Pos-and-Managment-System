<template>
  <CommonModuleLocked
    v-if="!isFeatureEnabled('universal_history')"
    module-name="Universal History"
  />
  <div v-else class="p-4 md:p-8 space-y-6 bg-[#F6F3EE] dark:bg-[#121013] text-stone-900 dark:text-stone-100 min-h-full">
    <!-- PAGE HEADER -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2.5 flex-wrap">
          <h1 class="text-2xl md:text-3xl font-extrabold text-stone-900 dark:text-white tracking-tight">
            {{ $t('history.title') }}
          </h1>
          <span
            v-if="isScopedToSelf"
            class="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
          >
            {{ $t('history.your_activity_only') }}
          </span>
        </div>
        <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
          {{ $t('history.subtitle') }}
        </p>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <button
          type="button"
          @click="exportCsv"
          :disabled="!items.length"
          class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C181C] text-xs font-bold text-stone-700 dark:text-stone-200 hover:border-[#C5A059] transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-[#C5A059]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          <span>{{ $t('history.export_csv') }}</span>
        </button>

        <button
          type="button"
          @click="loadHistory"
          :disabled="loading"
          class="px-4 py-2.5 rounded-full bg-[#7A1A24] hover:bg-[#94222E] text-white text-xs font-bold shadow-sm transition cursor-pointer btn-press disabled:opacity-50 whitespace-nowrap"
        >
          {{ loading ? '...' : $t('history.refresh') }}
        </button>
      </div>
    </div>

    <p v-if="pageError" role="alert" class="text-sm text-rose-600 dark:text-rose-400">
      {{ pageError }}
    </p>

    <!-- CATEGORY TABS -->
    <div class="flex items-center gap-2 overflow-x-auto pb-1">
      <button
        v-for="tab in visibleTabs"
        :key="tab.key"
        type="button"
        @click="activeCategory = tab.key"
        :class="activeCategory === tab.key
          ? 'bg-[#7A1A24] text-white border-[#7A1A24] shadow-sm'
          : 'bg-white dark:bg-[#1C181C] text-stone-700 dark:text-stone-300 border-stone-200/80 dark:border-stone-800 hover:border-stone-400'"
        class="inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
      >
        <span>{{ tab.label }}</span>
        <span
          :class="activeCategory === tab.key
            ? 'bg-white/20 text-white'
            : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'"
          class="px-1.5 py-0.5 rounded-full font-mono text-[10px]"
        >
          {{ counts[tab.key] ?? 0 }}
        </span>
      </button>
    </div>

    <!-- FILTER TOOLBAR -->
    <div class="bg-white dark:bg-[#1C181C] rounded-2xl border border-stone-200/80 dark:border-stone-800 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <!-- Search -->
      <div class="relative flex-1 max-w-md">
        <input
          v-model="searchQuery"
          type="text"
          :placeholder="$t('history.search_placeholder')"
          class="w-full pl-9 pr-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-xs text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059]"
        />
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 absolute left-3 top-2.5 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <!-- Date Range Pills -->
        <div class="inline-flex rounded-xl p-0.5 bg-stone-100 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800">
          <button
            v-for="range in dateRanges"
            :key="range.value"
            type="button"
            @click="selectedRange = range.value"
            :class="selectedRange === range.value
              ? 'bg-white dark:bg-[#1C181C] text-[#7A1A24] dark:text-[#E6C98A] shadow-2xs'
              : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'"
            class="px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap"
          >
            {{ range.label }}
          </button>
        </div>

        <!-- Staff Filter (Admin / Owner / Auditor) -->
        <div v-if="!isScopedToSelf && staffOptions.length > 0" class="w-44">
          <AppSelect
            v-model="selectedStaff"
            :options="staffSelectOptions"
            size="sm"
          />
        </div>
      </div>
    </div>

    <!-- TIMELINE TABLE -->
    <section class="bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/80 dark:border-stone-800 shadow-xs overflow-hidden">
      <div v-if="loading && !items.length" class="p-10 text-center text-sm text-stone-500 dark:text-stone-400">
        Loading universal history...
      </div>

      <div v-else-if="!items.length" class="p-10 text-center space-y-1.5">
        <p class="text-sm font-bold text-stone-700 dark:text-stone-200">{{ $t('history.no_events') }}</p>
        <p class="text-xs text-stone-500 dark:text-stone-400">
          {{ $t('history.no_events_sub') }}
        </p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-stone-200/80 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/40 text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              <th class="px-4 py-3">Time</th>
              <th class="px-4 py-3">Category</th>
              <th class="px-4 py-3">Event &amp; Details</th>
              <th class="px-4 py-3">Staff</th>
              <th class="px-4 py-3 text-right">Amount</th>
              <th class="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 dark:divide-stone-800/80 text-xs">
            <tr
              v-for="ev in items"
              :key="ev.id"
              class="hover:bg-stone-50/70 dark:hover:bg-stone-900/40 transition-colors"
            >
              <td class="px-4 py-3.5 whitespace-nowrap font-mono text-[11px] text-stone-500 dark:text-stone-400">
                {{ formatDateTime(ev.timestamp) }}
              </td>

              <td class="px-4 py-3.5 whitespace-nowrap">
                <span :class="categoryBadgeClass(ev.category)" class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase">
                  {{ categoryLabel(ev.category) }}
                </span>
              </td>

              <td class="px-4 py-3.5 min-w-[220px]">
                <div class="font-bold text-stone-900 dark:text-white flex items-center gap-2">
                  <span>{{ ev.title }}</span>
                  <span
                    v-if="ev.status"
                    class="px-1.5 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-[9.5px] font-mono text-stone-600 dark:text-stone-300"
                  >
                    {{ ev.status }}
                  </span>
                </div>
                <p class="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 truncate max-w-[360px]" :title="ev.description">
                  {{ ev.description }}
                </p>
              </td>

              <td class="px-4 py-3.5 whitespace-nowrap font-semibold text-stone-700 dark:text-stone-300">
                {{ ev.actor_name }}
              </td>

              <td class="px-4 py-3.5 text-right font-mono tabular-nums whitespace-nowrap font-bold text-stone-900 dark:text-white">
                {{ ev.amount_usd !== null ? `$${Number(ev.amount_usd).toFixed(2)}` : '—' }}
              </td>

              <td class="px-4 py-3.5 text-right whitespace-nowrap">
                <NuxtLink
                  v-if="ev.link"
                  :to="ev.link"
                  class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:border-[#C5A059] text-[11px] font-bold text-[#7A1A24] dark:text-[#E6C98A] transition"
                >
                  {{ $t('history.open_link') }}
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useApi } from '~/composables/useApi'
import { usePlatformConfig } from '~/composables/usePlatformConfig'

type CategoryKey = 'all' | 'sales' | 'quotes' | 'registers' | 'adjustments' | 'settings' | 'logins'

interface HistoryItem {
  id: string
  category: Exclude<CategoryKey, 'all'>
  action: string
  reference: string
  title: string
  description: string
  amount_usd: number | null
  actor_id: number | null
  actor_name: string
  status: string
  link: string | null
  timestamp: string
}

const api = useApi()
const { isFeatureEnabled } = usePlatformConfig()

const loading = ref(false)
const pageError = ref('')
const items = ref<HistoryItem[]>([])
const counts = ref<Record<CategoryKey, number>>({
  all: 0,
  sales: 0,
  quotes: 0,
  registers: 0,
  adjustments: 0,
  settings: 0,
  logins: 0
})
const { t } = useI18n()
const staffOptions = ref<string[]>([])
const staffSelectOptions = computed(() => [
  { value: '', label: t('history.all_staff') },
  ...staffOptions.value.map((staff) => ({ value: staff, label: staff }))
])
const isScopedToSelf = ref(false)

const activeCategory = ref<CategoryKey>('all')
const searchQuery = ref('')
const selectedRange = ref<'today' | '7days' | '30days' | 'all'>('30days')
const selectedStaff = ref('')

const dateRanges = computed(() => [
  { value: 'today' as const, label: t('history.today') },
  { value: '7days' as const, label: t('history.days_7') },
  { value: '30days' as const, label: t('history.days_30') },
  { value: 'all' as const, label: t('history.all_time') }
])

const allTabs = computed<{ key: CategoryKey; label: string; adminOnly?: boolean }[]>(() => [
  { key: 'all', label: t('history.all') },
  { key: 'sales', label: t('history.sales_returns') },
  { key: 'quotes', label: t('history.quotations') },
  { key: 'registers', label: t('history.register_shifts') },
  { key: 'adjustments', label: t('history.stock_adjustments'), adminOnly: true },
  { key: 'settings', label: t('history.exchange_settings'), adminOnly: true },
  { key: 'logins', label: t('history.staff_logins') }
])

const visibleTabs = computed(() =>
  allTabs.value.filter((tab) => !tab.adminOnly || !isScopedToSelf.value)
)

const todayPhnomPenh = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Phnom_Penh' }).format(new Date())

const dateWindow = computed(() => {
  if (selectedRange.value === 'all') return { from: '', to: '' }
  const today = todayPhnomPenh()
  if (selectedRange.value === 'today') return { from: today, to: today }
  const d = new Date(`${today}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - (selectedRange.value === '7days' ? 6 : 29))
  return { from: d.toISOString().slice(0, 10), to: today }
})

const loadHistory = async () => {
  if (!isFeatureEnabled('universal_history')) return
  loading.value = true
  pageError.value = ''
  try {
    const query = new URLSearchParams()
    if (activeCategory.value !== 'all') query.set('category', activeCategory.value)
    if (searchQuery.value.trim()) query.set('search', searchQuery.value.trim())
    if (dateWindow.value.from) query.set('from', dateWindow.value.from)
    if (dateWindow.value.to) query.set('to', dateWindow.value.to)
    if (selectedStaff.value) query.set('staff', selectedStaff.value)

    const res = await api.get<{
      items: HistoryItem[]
      counts: Record<CategoryKey, number>
      staff_options: string[]
      is_scoped_to_self: boolean
    }>(`/history?${query.toString()}`)

    items.value = res.items || []
    counts.value = res.counts || counts.value
    staffOptions.value = res.staff_options || []
    isScopedToSelf.value = Boolean(res.is_scoped_to_self)
  } catch (err: any) {
    pageError.value = err?.message || 'Could not load universal history.'
  } finally {
    loading.value = false
  }
}

let searchDebounce: ReturnType<typeof setTimeout> | null = null
watch([activeCategory, selectedRange, selectedStaff], () => {
  void loadHistory()
})
watch(searchQuery, () => {
  if (searchDebounce) clearTimeout(searchDebounce)
  searchDebounce = setTimeout(() => void loadHistory(), 220)
})

onMounted(loadHistory)

const csvCell = (val: unknown) => {
  const s = String(val ?? '')
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s
  return `"${safe.replace(/"/g, '""')}"`
}

const exportCsv = () => {
  if (!items.value.length || !import.meta.client) return
  const headers = ['Timestamp', 'Category', 'Reference', 'Title', 'Description', 'Staff', 'Amount (USD)', 'Status']
  const rows = items.value.map((ev) => [
    formatDateTime(ev.timestamp),
    categoryLabel(ev.category),
    ev.reference,
    ev.title,
    ev.description,
    ev.actor_name,
    ev.amount_usd !== null ? ev.amount_usd.toFixed(2) : '',
    ev.status
  ])
  const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `universal-history-${todayPhnomPenh()}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

const categoryLabel = (cat: string) => ({
  sales: 'Sale',
  quotes: 'Quote',
  registers: 'Register',
  adjustments: 'Stock Adj',
  settings: 'Settings',
  logins: 'Login'
}[cat] || cat)

const categoryBadgeClass = (cat: string) => ({
  sales: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300',
  quotes: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300',
  registers: 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300',
  adjustments: 'bg-violet-100 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300',
  settings: 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300',
  logins: 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
}[cat] || 'bg-stone-100 text-stone-700')

const formatDateTime = (iso?: string | null) => {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Phnom_Penh',
    day: '2-digit',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>
