<template>
  <CommonModuleLocked
    v-if="!isFeatureEnabled('pos_register')"
    module-name="Daily Register Open & Close"
  />
  <div v-else class="p-4 md:p-8 space-y-6 bg-[#F6F3EE] dark:bg-[#121013] text-stone-900 dark:text-stone-100 min-h-full">
    <!-- PAGE HEADER -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl md:text-3xl font-extrabold text-stone-900 dark:text-white tracking-tight">
          {{ $t('registers.title') }}
        </h1>
        <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
          {{ $t('registers.subtitle') }}
        </p>
      </div>

      <div class="flex items-center gap-2.5">
        <button
          type="button"
          @click="refreshAll"
          :disabled="loading"
          class="px-4 py-2.5 rounded-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C181C] text-xs font-bold text-stone-700 dark:text-stone-200 hover:border-stone-400 transition cursor-pointer disabled:opacity-50"
        >
          {{ loading ? '...' : $t('registers.refresh') }}
        </button>

        <button
          v-if="canOperateRegister"
          type="button"
          data-testid="registers-primary-action-btn"
          @click="openModal(isRegisterOpen ? 'close' : 'open')"
          :class="isRegisterOpen
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
            : 'bg-[#7A1A24] hover:bg-[#94222E] text-white'"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs md:text-sm font-bold shadow-md transition-all btn-press cursor-pointer"
        >
          <span :class="isRegisterOpen ? 'bg-emerald-200' : 'bg-[#E6C98A]'" class="w-2 h-2 rounded-full" />
          <span>{{ isRegisterOpen ? $t('registers.close_register') : $t('registers.open_register') }}</span>
        </button>
      </div>
    </div>

    <p v-if="pageError" role="alert" class="text-sm text-rose-600 dark:text-rose-400">
      {{ pageError }}
    </p>

    <!-- CURRENT OPEN SHIFT BANNER -->
    <section
      v-if="isRegisterOpen && currentShift"
      data-testid="current-open-shift-card"
      class="bg-white dark:bg-[#1C181C] rounded-3xl border border-emerald-200/80 dark:border-emerald-900/60 p-5 md:p-6 shadow-xs space-y-5"
    >
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 flex items-center justify-center shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="text-base font-extrabold text-stone-900 dark:text-white">
                Current Open Shift #{{ currentShift.id }}
              </h2>
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
                OPEN
              </span>
              <span
                v-if="currentShift.blind_mode"
                class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
              >
                {{ $t('registers.blind_close_active') }}
              </span>
            </div>
            <p class="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Opened by <span class="font-semibold text-stone-700 dark:text-stone-200">{{ currentShift.opened_by_name }}</span>
              at {{ formatDateTime(currentShift.opened_at) }}
              <span v-if="currentShift.opening_note"> · {{ currentShift.opening_note }}</span>
            </p>
          </div>
        </div>

        <NuxtLink
          to="/pos"
          class="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-[#7A1A24] hover:text-white text-xs font-bold text-stone-700 dark:text-stone-200 transition"
        >
          {{ $t('registers.go_to_pos') }}
        </NuxtLink>
      </div>

      <!-- METRIC GRID -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div class="p-4 rounded-2xl bg-stone-50/80 dark:bg-stone-900/60 border border-stone-200/70 dark:border-stone-800">
          <p class="text-[11px] font-semibold text-stone-500 dark:text-stone-400">{{ $t('registers.opening_float') }}</p>
          <p class="text-base font-black font-mono tabular-nums text-stone-900 dark:text-white mt-1">
            ${{ fmtUsd(currentShift.opening_usd) }}
          </p>
          <p class="text-xs font-mono tabular-nums text-stone-500 dark:text-stone-400">
            ៛{{ fmtKhr(currentShift.opening_khr) }}
          </p>
        </div>

        <div class="p-4 rounded-2xl bg-stone-50/80 dark:bg-stone-900/60 border border-stone-200/70 dark:border-stone-800">
          <p class="text-[11px] font-semibold text-stone-500 dark:text-stone-400">{{ $t('registers.shift_orders') }}</p>
          <p class="text-base font-black font-mono tabular-nums text-stone-900 dark:text-white mt-1">
            {{ currentShift.sales_count }}
          </p>
          <p class="text-xs text-stone-500 dark:text-stone-400">
            Since shift opened
          </p>
        </div>

        <template v-if="currentShift.live_summary">
          <div class="p-4 rounded-2xl bg-stone-50/80 dark:bg-stone-900/60 border border-stone-200/70 dark:border-stone-800">
            <p class="text-[11px] font-semibold text-stone-500 dark:text-stone-400">{{ $t('registers.live_expected_cash') }}</p>
            <p class="text-base font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-1">
              ${{ fmtUsd(currentShift.live_summary.expected_usd) }}
            </p>
            <p class="text-xs font-mono tabular-nums text-stone-500 dark:text-stone-400">
              ៛{{ fmtKhr(currentShift.live_summary.expected_khr) }}
            </p>
          </div>

          <div class="p-4 rounded-2xl bg-stone-50/80 dark:bg-stone-900/60 border border-stone-200/70 dark:border-stone-800">
            <p class="text-[11px] font-semibold text-stone-500 dark:text-stone-400">{{ $t('registers.khqr_card_sales') }}</p>
            <p class="text-base font-black font-mono tabular-nums text-stone-900 dark:text-white mt-1">
              ${{ fmtUsd(currentShift.live_summary.khqr_sales_usd + currentShift.live_summary.card_sales_usd) }}
            </p>
            <p class="text-xs text-stone-500 dark:text-stone-400">
              Tracked outside cash drawer
            </p>
          </div>
        </template>

        <div
          v-else
          class="col-span-2 p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 flex items-center"
        >
          <p class="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            Expected drawer totals are hidden during an active shift for Blind Close accuracy. Count your physical USD &amp; KHR bills when closing to reveal the reconciled summary.
          </p>
        </div>
      </div>
    </section>

    <!-- CLOSED STATE BANNER -->
    <section
      v-else
      data-testid="register-closed-banner"
      class="bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/80 dark:border-stone-800 p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
    >
      <div class="flex items-center gap-3.5">
        <div class="w-10 h-10 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25 flex items-center justify-center shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <div>
          <h2 class="text-base font-extrabold text-stone-900 dark:text-white">
            {{ $t('registers.register_closed') }}
          </h2>
          <p class="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            {{ $t('registers.register_closed_sub') }}
          </p>
        </div>
      </div>

      <button
        v-if="canOperateRegister"
        type="button"
        @click="openModal('open')"
        class="px-5 py-2.5 rounded-full bg-[#7A1A24] hover:bg-[#94222E] text-white text-xs font-bold shadow-sm transition cursor-pointer btn-press shrink-0"
      >
        {{ $t('registers.open_now') }}
      </button>
    </section>

    <!-- SHIFT HISTORY TABLE -->
    <section class="bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/80 dark:border-stone-800 shadow-xs overflow-hidden">
      <div class="px-5 py-4 border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between">
        <div>
          <h2 class="text-base font-extrabold text-stone-900 dark:text-white">{{ $t('registers.shift_history') }}</h2>
          <p class="text-xs text-stone-500 dark:text-stone-400">
            {{ shiftHistory.length }} recorded {{ shiftHistory.length === 1 ? 'shift' : 'shifts' }}
          </p>
        </div>
      </div>

      <div v-if="loading && !shiftHistory.length" class="p-8 text-center text-sm text-stone-500 dark:text-stone-400">
        Loading register shifts...
      </div>

      <div v-else-if="!shiftHistory.length" class="p-10 text-center space-y-2">
        <p class="text-sm font-bold text-stone-700 dark:text-stone-200">{{ $t('registers.no_shifts') }}</p>
        <p class="text-xs text-stone-500 dark:text-stone-400">
          {{ $t('registers.no_shifts_sub') }}
        </p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-stone-200/80 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/40 text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              <th class="px-4 py-3">Shift</th>
              <th class="px-4 py-3">Opened / Closed</th>
              <th class="px-4 py-3 text-right">Opening Float</th>
              <th class="px-4 py-3 text-right">Orders &amp; KHQR</th>
              <th class="px-4 py-3 text-right">Counted / Expected</th>
              <th class="px-4 py-3 text-right">Variance</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 dark:divide-stone-800/80 text-xs">
            <tr
              v-for="shift in shiftHistory"
              :key="shift.id"
              class="hover:bg-stone-50/70 dark:hover:bg-stone-900/40 transition-colors"
            >
              <!-- Shift # & Status -->
              <td class="px-4 py-3.5 align-top whitespace-nowrap">
                <div class="font-bold font-mono text-stone-900 dark:text-white">#{{ shift.id }}</div>
                <span
                  :class="shift.status === 'OPEN'
                    ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'"
                  class="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
                >
                  {{ shift.status }}
                </span>
              </td>

              <!-- Staff & Timestamps -->
              <td class="px-4 py-3.5 align-top min-w-[190px]">
                <div class="text-stone-800 dark:text-stone-200">
                  <span class="font-semibold">{{ shift.opened_by_name }}</span>
                  <span class="text-stone-400 ml-1">{{ formatDateTime(shift.opened_at) }}</span>
                </div>
                <div v-if="shift.closed_at" class="text-stone-500 dark:text-stone-400 mt-0.5">
                  Closed by <span class="font-medium text-stone-700 dark:text-stone-300">{{ shift.closed_by_name }}</span>
                  <span class="ml-1">{{ formatDateTime(shift.closed_at) }}</span>
                </div>
                <p v-if="shift.closing_note || shift.opening_note" class="text-[11px] text-stone-500 dark:text-stone-400 mt-1 truncate max-w-[260px]" :title="shift.closing_note || shift.opening_note">
                  {{ shift.closing_note || shift.opening_note }}
                </p>
              </td>

              <!-- Opening Float -->
              <td class="px-4 py-3.5 align-top text-right font-mono tabular-nums whitespace-nowrap">
                <div class="font-semibold text-stone-900 dark:text-white">${{ fmtUsd(shift.opening_usd) }}</div>
                <div class="text-stone-500 dark:text-stone-400">៛{{ fmtKhr(shift.opening_khr) }}</div>
              </td>

              <!-- Orders & KHQR -->
              <td class="px-4 py-3.5 align-top text-right font-mono tabular-nums whitespace-nowrap">
                <div class="font-semibold text-stone-900 dark:text-white">{{ shift.sales_count }} orders</div>
                <div v-if="shift.status === 'CLOSED'" class="text-stone-500 dark:text-stone-400">
                  KHQR ${{ fmtUsd(shift.khqr_sales_usd) }}
                </div>
                <div v-else class="text-stone-400">In progress</div>
              </td>

              <!-- Counted / Expected -->
              <td class="px-4 py-3.5 align-top text-right font-mono tabular-nums whitespace-nowrap">
                <template v-if="shift.status === 'CLOSED'">
                  <div class="font-semibold text-stone-900 dark:text-white">
                    ${{ fmtUsd(shift.counted_usd) }}
                    <span class="text-stone-400 font-normal">/ ${{ fmtUsd(shift.expected_usd) }}</span>
                  </div>
                  <div class="text-stone-500 dark:text-stone-400">
                    ៛{{ fmtKhr(shift.counted_khr) }}
                    <span class="text-stone-400">/ ៛{{ fmtKhr(shift.expected_khr) }}</span>
                  </div>
                </template>
                <span v-else class="text-stone-400">—</span>
              </td>

              <!-- Variance -->
              <td class="px-4 py-3.5 align-top text-right font-mono tabular-nums whitespace-nowrap">
                <template v-if="shift.status === 'CLOSED'">
                  <div :class="varianceClass(shift.variance_usd)" class="font-bold">
                    {{ formatSignedUsd(shift.variance_usd) }}
                  </div>
                  <div :class="varianceClass(shift.variance_khr)" class="font-semibold">
                    {{ formatSignedKhr(shift.variance_khr) }}
                  </div>
                </template>
                <span v-else class="text-stone-400">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <PosRegisterModal
      v-model="showModal"
      :mode="modalMode"
      @opened="refreshAll"
      @closed="refreshAll"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { usePlatformConfig } from '~/composables/usePlatformConfig'
import { useRegister } from '~/composables/useRegister'

const { isFeatureEnabled } = usePlatformConfig()
const {
  isRegisterOpen,
  currentShift,
  shiftHistory,
  canOperateRegister,
  fetchCurrentRegister,
  fetchShiftHistory
} = useRegister()

const loading = ref(false)
const pageError = ref('')
const showModal = ref(false)
const modalMode = ref<'open' | 'close'>('open')

const openModal = (mode: 'open' | 'close') => {
  modalMode.value = mode
  showModal.value = true
}

const refreshAll = async () => {
  if (!isFeatureEnabled('pos_register')) return
  loading.value = true
  pageError.value = ''
  try {
    await Promise.all([fetchCurrentRegister(), fetchShiftHistory()])
  } catch (err: any) {
    pageError.value = err?.message || 'Could not load register shifts.'
  } finally {
    loading.value = false
  }
}

onMounted(refreshAll)

const fmtUsd = (val?: number | null) => Number(val || 0).toFixed(2)
const fmtKhr = (val?: number | null) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(Number(val || 0)))
const formatSignedUsd = (val?: number | null) => {
  const n = Number(val || 0)
  if (n === 0) return '$0.00'
  return `${n > 0 ? '+' : '-'}$${Math.abs(n).toFixed(2)}`
}
const formatSignedKhr = (val?: number | null) => {
  const n = Math.round(Number(val || 0))
  if (n === 0) return '៛0'
  return `${n > 0 ? '+' : '-'}៛${fmtKhr(Math.abs(n))}`
}
const varianceClass = (val?: number | null) => {
  const n = Number(val || 0)
  if (n === 0) return 'text-emerald-600 dark:text-emerald-400'
  if (n > 0) return 'text-amber-600 dark:text-amber-400'
  return 'text-rose-600 dark:text-rose-400'
}
const formatDateTime = (iso?: string | null) => {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Phnom_Penh',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>
