<template>
  <div class="invoice-print-page min-h-screen bg-[#ECE7DF] dark:bg-[#0E0C0F] text-stone-900 print:bg-white print:min-h-0 flex flex-col font-sans select-none">
    <!-- ON-SCREEN TOP CONTROL BAR (STRICTLY HIDDEN DURING PRINT) -->
    <header class="print:hidden sticky top-0 z-50 bg-white/90 dark:bg-stone-900/90 backdrop-blur-md border-b border-stone-200 dark:border-stone-800 px-4 md:px-8 py-3 flex items-center justify-between shadow-xs">
      <div class="flex items-center gap-3">
        <button
          type="button"
          @click="handleBack"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-50 dark:hover:bg-stone-700 text-xs font-bold text-stone-700 dark:text-stone-300 transition cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>Back to Quotations</span>
        </button>

        <div class="hidden sm:flex items-center gap-2 text-xs">
          <span class="w-2 h-2 rounded-full bg-amber-500"></span>
          <span class="font-bold text-stone-800 dark:text-stone-200">
            {{ targetQuote?.reference_no || 'Quotation Preview' }}
          </span>
          <span class="text-stone-400">
            • A5 Quotation (148mm × 210mm)
          </span>
        </div>
      </div>

      <button
        type="button"
        @click="triggerPrint"
        :disabled="!targetQuote"
        class="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#8B263E] hover:bg-[#721F32] text-white text-xs font-bold shadow-sm transition btn-press cursor-pointer disabled:opacity-50"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-[#C5A059]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
        </svg>
        <span>Print A5 Quotation</span>
      </button>
    </header>

    <!-- MAIN PREVIEW DESK -->
    <main class="flex-1 flex items-center justify-center p-4 sm:p-8 print:p-0">
      <div v-if="targetQuote" data-invoice-ready>
        <InvoiceA5Invoice
          :invoice-data="targetQuote"
          :exchange-rate="targetQuote.exchange_rate"
          document-type="quote"
        />
      </div>

      <p v-else-if="loading" role="status" class="print:hidden text-sm text-stone-500">
        Loading quotation...
      </p>

      <div v-else class="text-center p-8 bg-white dark:bg-stone-900 rounded-3xl shadow-sm border border-stone-200 dark:border-stone-800 max-w-md print:hidden">
        <h2 class="text-lg font-bold text-stone-900 dark:text-stone-100 mb-1">Quotation Not Found</h2>
        <p class="text-xs text-stone-500 mb-4">This quotation could not be found or you do not have access.</p>
        <button
          type="button"
          @click="router.push('/quotes')"
          class="px-4 py-2 bg-[#8B263E] text-white text-xs font-bold rounded-xl cursor-pointer"
        >
          Return to Quotations
        </button>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuotes, type QuoteRecord } from '~/composables/useQuotes'
import { usePlatformConfig } from '~/composables/usePlatformConfig'

definePageMeta({
  layout: false
})

useHead({
  title: 'Print A5 Quotation — Atelier POS'
})

const route = useRoute()
const router = useRouter()
const { fetchQuote } = useQuotes()
const { loadPlatformConfig } = usePlatformConfig()

const targetQuote = ref<QuoteRecord | null>(null)
const loading = ref(true)

watch(() => route.query.id, async (id) => {
  if (!import.meta.client) return
  loading.value = true
  targetQuote.value = null
  try {
    await loadPlatformConfig().catch(() => null)
    if (id) {
      targetQuote.value = await fetchQuote(String(id))
    }
  } catch {
    targetQuote.value = null
  } finally {
    loading.value = false
  }
}, { immediate: true })

const handleBack = () => {
  router.push('/quotes')
}

const triggerPrint = () => {
  window.print()
}
</script>

<style scoped>
@media print {
  @page a5-invoice {
    size: 148mm 210mm;
    margin: 0;
  }

  .invoice-print-page {
    page: a5-invoice;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
</style>
