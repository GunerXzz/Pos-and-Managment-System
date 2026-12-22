<template>
  <div
    v-if="modelValue"
    role="dialog"
    aria-modal="true"
    aria-labelledby="rateModalHeading"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in"
    @click.self="close"
  >
    <form
      @submit.prevent="handleSave"
      class="bg-white dark:bg-[#1C181C] rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-stone-200/80 dark:border-stone-800 text-stone-900 dark:text-stone-100"
    >
      <!-- Header -->
      <div class="px-6 py-4 border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between">
        <div>
          <h3 id="rateModalHeading" class="text-base font-extrabold text-stone-900 dark:text-white">
            {{ $t('exchange.title') }}
          </h3>
          <p class="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            {{ $t('exchange.subtitle') }}
          </p>
        </div>
        <button
          type="button"
          @click="close"
          class="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
          aria-label="Close"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div class="p-6 space-y-4">
        <!-- Error banner -->
        <div
          v-if="errorMsg"
          role="alert"
          class="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300"
        >
          {{ errorMsg }}
        </div>

        <!-- Mode Selector Cards -->
        <div class="grid grid-cols-2 gap-3">
          <button
            type="button"
            @click="selectedMode = 'nbc'"
            :class="selectedMode === 'nbc'
              ? 'border-[#8B263E] bg-[#8B263E]/5 dark:bg-[#8B263E]/15 ring-2 ring-[#8B263E]/20'
              : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'"
            class="p-3.5 rounded-2xl border text-left transition cursor-pointer"
          >
            <div class="flex items-center justify-between mb-1">
              <span class="text-xs font-extrabold text-stone-900 dark:text-white">{{ $t('exchange.nbc_official') }}</span>
              <span
                :class="selectedMode === 'nbc' ? 'bg-[#8B263E]' : 'bg-stone-300 dark:bg-stone-700'"
                class="w-2.5 h-2.5 rounded-full"
              />
            </div>
            <p class="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
              {{ $t('exchange.nbc_desc') }}
            </p>
          </button>

          <button
            type="button"
            @click="selectedMode = 'manual'"
            :class="selectedMode === 'manual'
              ? 'border-[#8B263E] bg-[#8B263E]/5 dark:bg-[#8B263E]/15 ring-2 ring-[#8B263E]/20'
              : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'"
            class="p-3.5 rounded-2xl border text-left transition cursor-pointer"
          >
            <div class="flex items-center justify-between mb-1">
              <span class="text-xs font-extrabold text-stone-900 dark:text-white">{{ $t('exchange.manual_input') }}</span>
              <span
                :class="selectedMode === 'manual' ? 'bg-[#8B263E]' : 'bg-stone-300 dark:bg-stone-700'"
                class="w-2.5 h-2.5 rounded-full"
              />
            </div>
            <p class="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
              {{ $t('exchange.manual_desc') }}
            </p>
          </button>
        </div>

        <!-- NBC Official Mode Panel -->
        <div
          v-if="selectedMode === 'nbc'"
          class="p-4 rounded-2xl bg-stone-50/90 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 space-y-3"
        >
          <div class="flex items-center justify-between gap-2">
            <div>
              <p class="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                National Bank of Cambodia (nbc.gov.kh)
              </p>
              <p class="text-xl font-black font-mono tabular-nums text-stone-900 dark:text-white mt-0.5">
                <template v-if="details?.nbc_rate">
                  $1 = ៛{{ formatKhr(details.nbc_rate) }}
                </template>
                <span v-else class="text-sm font-sans font-semibold text-amber-600 dark:text-amber-400">
                  {{ $t('exchange.not_synced') }}
                </span>
              </p>
              <p v-if="details?.nbc_synced_at" class="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                Synced {{ formatDate(details.nbc_synced_at) }}
                <span v-if="details?.nbc_source_date"> · NBC date: {{ details.nbc_source_date }}</span>
              </p>
            </div>

            <button
              type="button"
              @click="handleSyncNbc"
              :disabled="syncing"
              class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50 shrink-0"
            >
              {{ syncing ? '...' : $t('exchange.sync_nbc_now') }}
            </button>
          </div>
        </div>

        <!-- Manual Input Mode Panel -->
        <div
          v-else
          class="p-4 rounded-2xl bg-stone-50/90 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 space-y-3"
        >
          <label class="block text-xs font-bold text-stone-700 dark:text-stone-300">
            Custom Rate (3,500 – 5,000 KHR per $1 USD)
          </label>
          <div class="relative">
            <span class="absolute left-3.5 top-2.5 text-sm font-mono font-bold text-stone-400">៛</span>
            <input
              type="number"
              v-model.number="tempManualRate"
              aria-label="Exchange Rate KHR per 1 USD"
              :min="minRate"
              :max="maxRate"
              step="any"
              required
              class="w-full pl-8 pr-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#121013] font-mono font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] text-stone-900 dark:text-white"
            />
          </div>
          <div class="flex items-center gap-2">
            <span class="text-[11px] text-stone-500">Quick pick:</span>
            <button
              v-for="preset in [4000, 4050, 4100]"
              :key="preset"
              type="button"
              @click="tempManualRate = preset"
              class="px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:border-[#C5A059] text-[11px] font-mono font-bold text-stone-700 dark:text-stone-200 transition cursor-pointer"
            >
              ៛{{ formatKhr(preset) }}
            </button>
          </div>
        </div>

        <!-- Footer Buttons -->
        <div class="pt-1 flex items-center justify-end gap-2.5">
          <button
            type="button"
            @click="close"
            class="px-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-bold text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="saving || (selectedMode === 'manual' && !isValidManualRate) || (selectedMode === 'nbc' && !details?.nbc_rate)"
            class="px-5 py-2.5 rounded-xl bg-[#8B263E] hover:bg-[#721F32] text-white text-xs font-bold transition cursor-pointer shadow-xs btn-press disabled:opacity-50"
          >
            {{ saving ? '...' : (selectedMode === 'nbc' ? $t('exchange.use_nbc_rate') : $t('exchange.save_manual_rate')) }}
          </button>
        </div>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

interface RateDetails {
  exchange_rate: number
  mode: 'manual' | 'nbc'
  manual_rate: number
  nbc_rate: number | null
  nbc_source_date: string | null
  nbc_synced_at: string | null
}

const props = defineProps<{
  modelValue: boolean
  rate: number
  details?: RateDetails | null
  syncing?: boolean
  saving?: boolean
  errorMessage?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'save', payload: { mode: 'manual' | 'nbc'; manual_rate?: number }): void
  (e: 'syncNbc'): void
}>()

const minRate = 3500
const maxRate = 5000
const selectedMode = ref<'manual' | 'nbc'>(props.details?.mode || 'manual')
const tempManualRate = ref(props.details?.manual_rate || props.rate || 4100)
const errorMsg = computed(() => props.errorMessage || '')

const isValidManualRate = computed(() =>
  Number.isFinite(tempManualRate.value) &&
  tempManualRate.value >= minRate &&
  tempManualRate.value <= maxRate
)

watch(() => props.modelValue, (open) => {
  if (open) {
    selectedMode.value = props.details?.mode || 'manual'
    tempManualRate.value = props.details?.manual_rate || props.rate || 4100
  }
})

const close = () => {
  emit('update:modelValue', false)
}

const handleSyncNbc = () => {
  emit('syncNbc')
}

const handleSave = () => {
  if (selectedMode.value === 'manual') {
    if (!isValidManualRate.value) return
    emit('save', { mode: 'manual', manual_rate: tempManualRate.value })
    return
  }
  emit('save', { mode: 'nbc' })
}

const formatKhr = (val?: number | null) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(Number(val || 0)))

const formatDate = (iso?: string | null) => {
  if (!iso) return ''
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Asia/Phnom_Penh',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>
