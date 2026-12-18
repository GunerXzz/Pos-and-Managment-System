<template>
  <div
    v-if="modelValue"
    role="dialog"
    aria-modal="true"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-fade-in"
    @click.self="handleBackdropClick"
  >
    <div class="bg-white dark:bg-[#1C181C] rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-stone-200/80 dark:border-stone-800 text-stone-900 dark:text-stone-100">
      <!-- HEADER -->
      <div class="px-6 py-4 border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div
            :class="headerBadgeClass"
            class="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
          >
            <svg v-if="effectiveMode === 'open'" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
            </svg>
            <svg v-else-if="effectiveMode === 'close'" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <h3 class="text-base font-bold text-stone-900 dark:text-white leading-tight">
              {{ headerTitle }}
            </h3>
            <p class="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              {{ headerSubtitle }}
            </p>
          </div>
        </div>
        <button
          v-if="dismissible || effectiveMode === 'summary'"
          type="button"
          @click="closeModal"
          class="text-stone-400 hover:text-stone-700 dark:hover:text-white p-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
          aria-label="Close modal"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- ERROR BANNER -->
      <div
        v-if="errorMessage"
        role="alert"
        class="mx-6 mt-4 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs font-medium text-rose-700 dark:text-rose-300"
      >
        {{ errorMessage }}
      </div>

      <!-- MODE 1: OPEN REGISTER -->
      <form v-if="effectiveMode === 'open'" @submit.prevent="submitOpen" class="p-6 space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
              Opening Float (USD $)
            </label>
            <input
              v-model.number="openForm.opening_usd"
              type="number"
              min="0"
              step="0.01"
              required
              class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-stone-900 dark:text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059]"
              placeholder="0.00"
            />
          </div>
          <div>
            <label class="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
              Opening Float (KHR ៛)
            </label>
            <input
              v-model.number="openForm.opening_khr"
              type="number"
              min="0"
              step="100"
              required
              class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-stone-900 dark:text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059]"
              placeholder="0"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
            Opening Note <span class="text-stone-400 font-normal">(optional)</span>
          </label>
          <input
            v-model="openForm.opening_note"
            type="text"
            maxlength="250"
            class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-stone-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059]"
            placeholder="e.g. Morning shift cash float verified"
          />
        </div>

        <div class="pt-2 flex items-center justify-end gap-2.5">
          <button
            v-if="dismissible"
            type="button"
            @click="closeModal"
            class="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            Cancel
          </button>
          <NuxtLink
            v-else
            to="/dashboard"
            class="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition"
          >
            Back to Dashboard
          </NuxtLink>
          <button
            type="submit"
            :disabled="submitting"
            class="px-5 py-2.5 rounded-xl bg-[#8B263E] hover:bg-[#721F32] disabled:opacity-50 text-white text-xs font-bold shadow-sm transition cursor-pointer btn-press"
          >
            {{ submitting ? 'Opening...' : 'Open Register & Start Shift' }}
          </button>
        </div>
      </form>

      <!-- MODE 2: BLIND CLOSE REGISTER -->
      <form v-else-if="effectiveMode === 'close'" @submit.prevent="submitClose" class="p-6 space-y-4">
        <div class="px-3.5 py-2.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>
            <strong>Blind Close:</strong> Count all physical USD and KHR cash currently in the drawer. Expected totals and Over/Short variance will be revealed after closing.
          </span>
        </div>

        <div v-if="currentShift" class="grid grid-cols-2 gap-2.5 text-xs bg-stone-50 dark:bg-stone-900/70 rounded-2xl p-3 border border-stone-200/70 dark:border-stone-800">
          <div>
            <span class="text-[10px] uppercase font-bold text-stone-400 block">Opened By</span>
            <span class="font-semibold text-stone-800 dark:text-stone-200">{{ currentShift.opened_by_name }}</span>
          </div>
          <div>
            <span class="text-[10px] uppercase font-bold text-stone-400 block">Shift Orders</span>
            <span class="font-mono font-bold text-stone-800 dark:text-stone-200">{{ currentShift.sales_count || 0 }} sales</span>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
              Counted Cash (USD $)
            </label>
            <input
              v-model.number="closeForm.counted_usd"
              type="number"
              min="0"
              step="0.01"
              required
              class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-stone-900 dark:text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059]"
              placeholder="0.00"
            />
          </div>
          <div>
            <label class="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
              Counted Cash (KHR ៛)
            </label>
            <input
              v-model.number="closeForm.counted_khr"
              type="number"
              min="0"
              step="100"
              required
              class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-stone-900 dark:text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059]"
              placeholder="0"
            />
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1.5">
            Closing Note <span class="text-stone-400 font-normal">(optional)</span>
          </label>
          <input
            v-model="closeForm.closing_note"
            type="text"
            maxlength="250"
            class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-stone-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059]"
            placeholder="e.g. End of day drawer count"
          />
        </div>

        <div class="pt-2 flex items-center justify-end gap-2.5">
          <button
            type="button"
            @click="closeModal"
            class="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            :disabled="submitting"
            class="px-5 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white text-xs font-bold shadow-sm transition cursor-pointer btn-press"
          >
            {{ submitting ? 'Closing...' : 'Confirm & Close Register' }}
          </button>
        </div>
      </form>

      <!-- MODE 3: POST-CLOSE RECONCILIATION SUMMARY -->
      <div v-else-if="closedSummary" class="p-6 space-y-4">
        <div class="grid grid-cols-2 gap-3 text-xs">
          <div class="p-3 rounded-2xl bg-stone-50 dark:bg-stone-900/70 border border-stone-200/70 dark:border-stone-800">
            <span class="text-[10px] font-bold uppercase text-stone-400 block">USD Variance</span>
            <span :class="varianceClass(closedSummary.variance_usd)" class="text-base font-black font-mono tabular-nums mt-0.5 block">
              {{ formatSignedUsd(closedSummary.variance_usd) }}
            </span>
            <span class="text-[10px] text-stone-400 font-mono">
              Exp ${{ fmtUsd(closedSummary.expected_usd) }} · Cnt ${{ fmtUsd(closedSummary.counted_usd) }}
            </span>
          </div>
          <div class="p-3 rounded-2xl bg-stone-50 dark:bg-stone-900/70 border border-stone-200/70 dark:border-stone-800">
            <span class="text-[10px] font-bold uppercase text-stone-400 block">KHR Variance</span>
            <span :class="varianceClass(closedSummary.variance_khr)" class="text-base font-black font-mono tabular-nums mt-0.5 block">
              {{ formatSignedKhr(closedSummary.variance_khr) }}
            </span>
            <span class="text-[10px] text-stone-400 font-mono">
              Exp ៛{{ fmtKhr(closedSummary.expected_khr) }} · Cnt ៛{{ fmtKhr(closedSummary.counted_khr) }}
            </span>
          </div>
        </div>

        <div class="rounded-2xl border border-stone-200/80 dark:border-stone-800 divide-y divide-stone-100 dark:divide-stone-800/70 text-xs">
          <div class="flex justify-between px-3.5 py-2">
            <span class="text-stone-500">Opening Float</span>
            <span class="font-mono font-semibold">${{ fmtUsd(closedSummary.opening_usd) }} / ៛{{ fmtKhr(closedSummary.opening_khr) }}</span>
          </div>
          <div class="flex justify-between px-3.5 py-2">
            <span class="text-stone-500">Cash Drawer Sales ({{ closedSummary.sales_count }} orders)</span>
            <span class="font-mono font-semibold text-emerald-600 dark:text-emerald-400">${{ fmtUsd(closedSummary.cash_sales_usd) }} / ៛{{ fmtKhr(closedSummary.cash_sales_khr) }}</span>
          </div>
          <div class="flex justify-between px-3.5 py-2">
            <span class="text-stone-500">KHQR / ABA Sales</span>
            <span class="font-mono font-semibold">${{ fmtUsd(closedSummary.khqr_sales_usd) }}</span>
          </div>
          <div v-if="(closedSummary.cash_refunds_usd || 0) > 0 || (closedSummary.cash_refunds_khr || 0) > 0" class="flex justify-between px-3.5 py-2">
            <span class="text-stone-500">Cash Refunds</span>
            <span class="font-mono font-semibold text-rose-600 dark:text-rose-400">-${{ fmtUsd(closedSummary.cash_refunds_usd) }} / -៛{{ fmtKhr(closedSummary.cash_refunds_khr) }}</span>
          </div>
        </div>

        <div class="pt-1 flex items-center justify-between gap-2">
          <NuxtLink
            to="/registers"
            @click="closeModal"
            class="text-xs font-bold text-[#8B263E] dark:text-[#E6C98A] hover:underline"
          >
            View Shift History →
          </NuxtLink>
          <button
            type="button"
            @click="closeModal"
            class="px-5 py-2.5 rounded-xl bg-[#8B263E] hover:bg-[#721F32] text-white text-xs font-bold shadow-sm transition cursor-pointer btn-press"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRegister, type RegisterShift } from '~/composables/useRegister'

const props = withDefaults(defineProps<{
  modelValue: boolean
  mode: 'open' | 'close'
  dismissible?: boolean
}>(), {
  dismissible: true
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'opened', shift: RegisterShift): void
  (e: 'closed', shift: RegisterShift): void
}>()

const { currentShift, openRegister, closeRegister } = useRegister()

const submitting = ref(false)
const errorMessage = ref('')
const closedSummary = ref<RegisterShift | null>(null)

const openForm = reactive({
  opening_usd: 0,
  opening_khr: 0,
  opening_note: ''
})

const closeForm = reactive({
  counted_usd: 0,
  counted_khr: 0,
  closing_note: ''
})

const effectiveMode = computed<'open' | 'close' | 'summary'>(() => {
  if (closedSummary.value) return 'summary'
  return props.mode
})

watch(() => props.modelValue, (open) => {
  if (open) {
    errorMessage.value = ''
    closedSummary.value = null
    openForm.opening_usd = 0
    openForm.opening_khr = 0
    openForm.opening_note = ''
    closeForm.counted_usd = 0
    closeForm.counted_khr = 0
    closeForm.closing_note = ''
  }
})

const headerTitle = computed(() => {
  if (effectiveMode.value === 'open') return 'Open Daily Register'
  if (effectiveMode.value === 'close') return 'Close Daily Register'
  return `Shift #${closedSummary.value?.id} Reconciled`
})

const headerSubtitle = computed(() => {
  if (effectiveMode.value === 'open') return 'Enter starting cash float to unlock POS checkout'
  if (effectiveMode.value === 'close') return 'Blind cash count for end-of-day reconciliation'
  return 'End-of-day drawer summary & variance'
})

const headerBadgeClass = computed(() => {
  if (effectiveMode.value === 'open') return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25'
  if (effectiveMode.value === 'close') return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/25'
  return 'bg-[#C5A059]/20 text-[#C5A059] border border-[#C5A059]/30'
})

const closeModal = () => {
  closedSummary.value = null
  emit('update:modelValue', false)
}

const handleBackdropClick = () => {
  if (props.dismissible || effectiveMode.value === 'summary') {
    closeModal()
  }
}

const submitOpen = async () => {
  if (submitting.value) return
  submitting.value = true
  errorMessage.value = ''
  try {
    const shift = await openRegister({
      opening_usd: Number(openForm.opening_usd) || 0,
      opening_khr: Number(openForm.opening_khr) || 0,
      opening_note: openForm.opening_note
    })
    emit('opened', shift)
    emit('update:modelValue', false)
  } catch (err: any) {
    errorMessage.value = err?.message || 'Could not open register.'
  } finally {
    submitting.value = false
  }
}

const submitClose = async () => {
  if (submitting.value) return
  submitting.value = true
  errorMessage.value = ''
  try {
    const closed = await closeRegister({
      counted_usd: Number(closeForm.counted_usd) || 0,
      counted_khr: Number(closeForm.counted_khr) || 0,
      closing_note: closeForm.closing_note
    })
    closedSummary.value = closed
    emit('closed', closed)
  } catch (err: any) {
    errorMessage.value = err?.message || 'Could not close register.'
  } finally {
    submitting.value = false
  }
}

const fmtUsd = (val?: number | null) => Number(val || 0).toFixed(2)
const fmtKhr = (val?: number | null) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(Number(val || 0)))
const formatSignedUsd = (val?: number | null) => {
  const n = Number(val || 0)
  if (n === 0) return '$0.00 (Balanced)'
  return `${n > 0 ? '+' : '-'}$${Math.abs(n).toFixed(2)}`
}
const formatSignedKhr = (val?: number | null) => {
  const n = Math.round(Number(val || 0))
  if (n === 0) return '៛0 (Balanced)'
  return `${n > 0 ? '+' : '-'}៛${fmtKhr(Math.abs(n))}`
}
const varianceClass = (val?: number | null) => {
  const n = Number(val || 0)
  if (n === 0) return 'text-emerald-600 dark:text-emerald-400'
  if (n > 0) return 'text-amber-600 dark:text-amber-400'
  return 'text-rose-600 dark:text-rose-400'
}
</script>
