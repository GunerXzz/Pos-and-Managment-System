<template>
  <CommonModuleLocked
    v-if="!isFeatureEnabled('quotations')"
    module-name="Quotations & Sample Invoices"
  />
  <div v-else class="p-4 md:p-8 space-y-6 bg-[#F6F3EE] dark:bg-[#121013] text-stone-900 dark:text-stone-100 min-h-full">
    <!-- PAGE HEADER -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl md:text-3xl font-extrabold text-stone-900 dark:text-white tracking-tight">
          {{ $t('quotes.title') }}
        </h1>
        <p class="text-xs md:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
          {{ $t('quotes.subtitle') }}
        </p>
      </div>

      <div class="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          @click="refreshList"
          :disabled="loading"
          class="px-4 py-2.5 rounded-full border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1C181C] text-xs font-bold text-stone-700 dark:text-stone-200 hover:border-stone-400 transition cursor-pointer disabled:opacity-50"
        >
          {{ loading ? '...' : $t('quotes.refresh') }}
        </button>

        <button
          v-if="canCreateQuote"
          type="button"
          data-testid="new-quote-btn"
          @click="openBuilder"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7A1A24] hover:bg-[#94222E] text-white text-xs md:text-sm font-bold shadow-md transition-all btn-press cursor-pointer whitespace-nowrap"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>{{ $t('quotes.new_quotation') }}</span>
        </button>
      </div>
    </div>

    <p v-if="pageError" role="alert" class="text-sm text-rose-600 dark:text-rose-400">
      {{ pageError }}
    </p>

    <!-- SAVED QUOTATIONS TABLE -->
    <section class="bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/80 dark:border-stone-800 shadow-xs overflow-hidden">
      <div class="px-5 py-4 border-b border-stone-200/80 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-extrabold text-stone-900 dark:text-white">{{ $t('quotes.saved_quotations') }}</h2>
          <p class="text-xs text-stone-500 dark:text-stone-400">
            {{ filteredQuotes.length }} {{ filteredQuotes.length === 1 ? 'quotation' : 'quotations' }}
          </p>
        </div>

        <input
          v-model="searchFilter"
          type="text"
          :placeholder="$t('quotes.search_placeholder')"
          class="w-full sm:w-64 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-xs text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059]"
        />
      </div>

      <div v-if="loading && !quotes.length" class="p-8 text-center text-sm text-stone-500 dark:text-stone-400">
        Loading quotations...
      </div>

      <div v-else-if="!filteredQuotes.length" class="p-10 text-center space-y-2">
        <p class="text-sm font-bold text-stone-700 dark:text-stone-200">{{ $t('quotes.no_quotations') }}</p>
        <p class="text-xs text-stone-500 dark:text-stone-400">
          {{ $t('quotes.no_quotations_sub') }}
        </p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-stone-200/80 dark:border-stone-800 bg-stone-50/80 dark:bg-stone-900/40 text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              <th class="px-4 py-3">Quote #</th>
              <th class="px-4 py-3">Customer</th>
              <th class="px-4 py-3">Date / Valid Until</th>
              <th class="px-4 py-3 text-right">Items &amp; Total</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-stone-100 dark:divide-stone-800/80 text-xs">
            <tr
              v-for="q in filteredQuotes"
              :key="q.id"
              class="hover:bg-stone-50/70 dark:hover:bg-stone-900/40 transition-colors"
            >
              <td class="px-4 py-3.5 whitespace-nowrap">
                <div class="font-bold font-mono text-stone-900 dark:text-white">{{ q.reference_no }}</div>
                <div class="text-[11px] text-stone-400">{{ q.created_by }}</div>
              </td>

              <td class="px-4 py-3.5 min-w-[160px]">
                <div class="font-semibold text-stone-900 dark:text-white">{{ q.customer_name }}</div>
                <div v-if="q.customer_phone" class="text-[11px] font-mono text-stone-500 dark:text-stone-400">
                  {{ q.customer_phone }}
                </div>
              </td>

              <td class="px-4 py-3.5 whitespace-nowrap">
                <div class="text-stone-700 dark:text-stone-300">{{ formatDateTime(q.createdAt) }}</div>
                <div v-if="q.valid_until" class="text-[11px] text-amber-700 dark:text-amber-300">
                  Valid until {{ q.valid_until }}
                </div>
              </td>

              <td class="px-4 py-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                <div class="font-bold text-stone-900 dark:text-white">${{ Number(q.total).toFixed(2) }}</div>
                <div class="text-[11px] text-stone-500 dark:text-stone-400">
                  {{ q.items.length }} {{ q.items.length === 1 ? 'item' : 'items' }} · ៛{{ formatKhr(q.totalKHR) }}
                </div>
              </td>

              <td class="px-4 py-3.5 whitespace-nowrap">
                <span :class="statusBadgeClass(q.status)" class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                  {{ q.status }}
                </span>
              </td>

              <td class="px-4 py-3.5 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1.5">
                  <NuxtLink
                    :to="`/print/quote?id=${q.id}`"
                    class="px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:border-[#C5A059] text-[11px] font-bold text-stone-700 dark:text-stone-200 transition"
                  >
                    {{ $t('quotes.print_a5') }}
                  </NuxtLink>

                  <button
                    v-if="canCreateQuote && q.status !== 'CONVERTED' && q.status !== 'CANCELLED'"
                    type="button"
                    @click="loadIntoPos(q)"
                    class="px-2.5 py-1.5 rounded-lg bg-[#7A1A24] hover:bg-[#94222E] text-white text-[11px] font-bold transition cursor-pointer"
                  >
                    {{ $t('quotes.load_into_pos') }}
                  </button>

                  <button
                    v-if="canCreateQuote && q.status !== 'CONVERTED'"
                    type="button"
                    @click="handleDelete(q)"
                    class="px-2 py-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                    title="Delete quotation"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- NEW QUOTATION BUILDER MODAL -->
    <div
      v-if="showBuilder"
      role="dialog"
      aria-modal="true"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 animate-fade-in"
      @click.self="showBuilder = false"
    >
      <div class="bg-white dark:bg-[#1C181C] rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden border border-stone-200/80 dark:border-stone-800">
        <!-- Modal Header -->
        <div class="px-6 py-4 border-b border-stone-200/80 dark:border-stone-800 flex items-center justify-between shrink-0">
          <div>
            <h3 class="text-base font-extrabold text-stone-900 dark:text-white">
              {{ $t('quotes.create_title') }}
            </h3>
            <p class="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Active exchange rate: $1 = ៛{{ formatKhr(activeExchangeRate) }} · Does not deduct inventory
            </p>
          </div>
          <button
            type="button"
            @click="showBuilder = false"
            class="p-1.5 rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Modal Body -->
        <div class="p-6 overflow-y-auto space-y-5 flex-1">
          <div
            v-if="builderError"
            role="alert"
            class="px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300"
          >
            {{ builderError }}
          </div>

          <!-- Customer & Validity Info -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label class="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">{{ $t('quotes.customer_name') }}</label>
              <input
                v-model="form.customer_name"
                type="text"
                placeholder="Walk-in Client"
                class="w-full px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-xs text-stone-900 dark:text-white focus:outline-none focus:border-[#C5A059]"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">{{ $t('quotes.phone') }}</label>
              <input
                v-model="form.customer_phone"
                type="text"
                placeholder="012 345 678"
                class="w-full px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-xs font-mono text-stone-900 dark:text-white focus:outline-none focus:border-[#C5A059]"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">{{ $t('quotes.address') }}</label>
              <input
                v-model="form.customer_address"
                type="text"
                placeholder="Phnom Penh"
                class="w-full px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-xs text-stone-900 dark:text-white focus:outline-none focus:border-[#C5A059]"
              />
            </div>
            <div>
              <label class="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">{{ $t('quotes.valid_until') }}</label>
              <input
                v-model="form.valid_until"
                type="date"
                class="w-full px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-xs font-mono text-stone-900 dark:text-white focus:outline-none focus:border-[#C5A059]"
              />
            </div>
          </div>

          <!-- Add Product Picker -->
          <div class="space-y-2">
            <label class="block text-xs font-bold text-stone-700 dark:text-stone-300">
              Add Silk Product from Catalog
            </label>
            <input
              v-model="productQuery"
              type="text"
              placeholder="Search by SKU code (e.g. OC-11) or product name..."
              class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-xs text-stone-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059]"
            />
            <div
              v-if="productQuery.trim().length > 0"
              class="max-h-40 overflow-y-auto rounded-xl border border-stone-200 dark:border-stone-800 divide-y divide-stone-100 dark:divide-stone-800 bg-white dark:bg-stone-950"
            >
              <button
                v-for="p in matchingProducts"
                :key="p.id"
                type="button"
                @click="addProductToQuote(p)"
                class="w-full px-3.5 py-2 text-left hover:bg-stone-50 dark:hover:bg-stone-900 flex items-center justify-between gap-2 text-xs cursor-pointer"
              >
                <div class="truncate">
                  <span class="font-mono font-bold text-[#7A1A24] dark:text-[#E6C98A] mr-1.5">{{ p.code }}</span>
                  <span class="font-khmer text-stone-800 dark:text-stone-200">{{ p.name }}</span>
                </div>
                <span class="font-mono font-bold text-stone-900 dark:text-white shrink-0">
                  ${{ Number(p.price).toFixed(2) }} / {{ p.unit }}
                </span>
              </button>
              <div v-if="!matchingProducts.length" class="px-3.5 py-2.5 text-xs text-stone-400">
                No matching products found.
              </div>
            </div>
          </div>

          <!-- Selected Quote Items -->
          <div class="rounded-2xl border border-stone-200/80 dark:border-stone-800 overflow-hidden">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="bg-stone-50 dark:bg-stone-900/60 border-b border-stone-200/80 dark:border-stone-800 text-[10px] font-bold uppercase text-stone-500">
                  <th class="px-3 py-2">Item</th>
                  <th class="px-2 py-2 w-20 text-center">Qty</th>
                  <th class="px-2 py-2 w-24 text-right">Price ($)</th>
                  <th class="px-2 py-2 w-24 text-right">Disc (%)</th>
                  <th class="px-3 py-2 w-24 text-right">Line Total</th>
                  <th class="px-2 py-2 w-8"></th>
                </tr>
              </thead>
              <tbody class="divide-y divide-stone-100 dark:divide-stone-800">
                <tr v-for="(item, idx) in form.items" :key="idx">
                  <td class="px-3 py-2">
                    <div class="font-semibold text-stone-900 dark:text-white font-khmer">{{ item.name }}</div>
                    <div class="text-[10px] font-mono text-stone-400">{{ item.product_code }} · {{ item.unit }}</div>
                  </td>
                  <td class="px-2 py-2">
                    <input
                      v-model.number="item.quantity"
                      type="number"
                      min="0.01"
                      step="any"
                      class="w-full px-2 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-center font-mono text-xs"
                    />
                  </td>
                  <td class="px-2 py-2">
                    <input
                      v-model.number="item.price"
                      type="number"
                      min="0"
                      step="0.01"
                      class="w-full px-2 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-right font-mono text-xs"
                    />
                  </td>
                  <td class="px-2 py-2">
                    <input
                      v-model.number="item.discount"
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      class="w-full px-2 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-right font-mono text-xs"
                    />
                  </td>
                  <td class="px-3 py-2 text-right font-mono font-bold tabular-nums">
                    ${{ computeLineNet(item).toFixed(2) }}
                  </td>
                  <td class="px-2 py-2 text-center">
                    <button
                      type="button"
                      @click="form.items.splice(idx, 1)"
                      class="text-stone-400 hover:text-rose-600 cursor-pointer"
                      aria-label="Remove item"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
                <tr v-if="!form.items.length">
                  <td colspan="6" class="px-4 py-6 text-center text-stone-400 text-xs">
                    Search above to add silk items to this quotation.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Notes & Totals Summary -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>
              <label class="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                Quotation Notes <span class="text-stone-400 font-normal">(optional)</span>
              </label>
              <textarea
                v-model="form.notes"
                rows="3"
                placeholder="e.g. Wholesale pricing valid for 7 days. Lead time 3 days."
                class="w-full px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-900/70 text-xs text-stone-900 dark:text-white focus:outline-none focus:border-[#C5A059]"
              />
            </div>

            <div class="p-4 rounded-2xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800 space-y-2 text-xs">
              <div class="flex justify-between text-stone-600 dark:text-stone-400">
                <span>Subtotal</span>
                <span class="font-mono font-bold text-stone-900 dark:text-white">${{ draftSubtotal.toFixed(2) }}</span>
              </div>
              <div class="flex items-center justify-between gap-2 text-stone-600 dark:text-stone-400">
                <span>Order Discount ($)</span>
                <input
                  v-model.number="form.global_discount"
                  type="number"
                  min="0"
                  step="0.01"
                  class="w-24 px-2 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-right font-mono text-xs text-stone-900 dark:text-white"
                />
              </div>
              <div class="pt-2 border-t border-stone-200 dark:border-stone-800 flex justify-between text-sm font-extrabold text-stone-900 dark:text-white">
                <span>Estimated Total</span>
                <span class="font-mono">${{ draftTotal.toFixed(2) }}</span>
              </div>
              <div class="flex justify-between text-[11px] font-mono text-stone-500 dark:text-stone-400">
                <span>In KHR (៛{{ formatKhr(activeExchangeRate) }})</span>
                <span class="font-bold">៛{{ formatKhr(draftTotalKhr) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Modal Footer -->
        <div class="px-6 py-4 border-t border-stone-200/80 dark:border-stone-800 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            @click="showBuilder = false"
            class="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            :disabled="saving || !form.items.length"
            @click="submitQuote(false)"
            class="px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold text-stone-800 dark:text-stone-100 hover:border-[#C5A059] transition cursor-pointer disabled:opacity-50"
          >
            {{ saving ? '...' : $t('quotes.save_quote') }}
          </button>
          <button
            type="button"
            :disabled="saving || !form.items.length"
            @click="submitQuote(true)"
            class="px-5 py-2.5 rounded-xl bg-[#7A1A24] hover:bg-[#94222E] text-white text-xs font-bold shadow-sm transition cursor-pointer btn-press disabled:opacity-50"
          >
            {{ saving ? '...' : $t('quotes.save_and_preview') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { usePlatformConfig } from '~/composables/usePlatformConfig'
import { usePosState } from '~/composables/usePosState'
import { useQuotes, type QuoteRecord } from '~/composables/useQuotes'
import { useUiAlert } from '~/composables/useUiAlert'

const router = useRouter()
const { isFeatureEnabled } = usePlatformConfig()
const { products, currentUser, storeSettings, fetchExchangeRate } = usePosState()
const { quotes, pendingPosQuote, fetchQuotes, createQuote, deleteQuote } = useQuotes()
const { showConfirm } = useUiAlert()

const loading = ref(false)
const saving = ref(false)
const pageError = ref('')
const builderError = ref('')
const searchFilter = ref('')
const showBuilder = ref(false)
const productQuery = ref('')

const canCreateQuote = computed(() =>
  ['ADMIN', 'CASHIER', 'PLATFORM_OWNER'].includes(currentUser.value?.role || '')
)

const activeExchangeRate = computed(() => Number(storeSettings.value?.exchangeRate) || 4100)

const defaultValidUntil = () => {
  const d = new Date()
  d.setDate(d.getDate() + 7)
  return d.toISOString().slice(0, 10)
}

interface DraftQuoteItem {
  product_id: number
  product_code: string
  name: string
  unit: string
  quantity: number
  price: number
  discount: number
  discountType: 'percent'
}

const form = reactive({
  customer_name: '',
  customer_phone: '',
  customer_address: '',
  valid_until: defaultValidUntil(),
  notes: '',
  global_discount: 0,
  items: [] as DraftQuoteItem[]
})

const openBuilder = () => {
  builderError.value = ''
  productQuery.value = ''
  form.customer_name = ''
  form.customer_phone = ''
  form.customer_address = ''
  form.valid_until = defaultValidUntil()
  form.notes = ''
  form.global_discount = 0
  form.items = []
  showBuilder.value = true
}

const matchingProducts = computed(() => {
  const q = productQuery.value.trim().toLowerCase()
  if (!q) return []
  return products.value
    .filter((p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q))
    .slice(0, 12)
})

const addProductToQuote = (p: any) => {
  const existing = form.items.find((i) => i.product_id === p.id)
  if (existing) {
    existing.quantity = Number((existing.quantity + 1).toFixed(2))
  } else {
    form.items.push({
      product_id: p.id,
      product_code: p.code || '',
      name: p.name,
      unit: p.unit || 'm',
      quantity: 1,
      price: Number(p.price) || 0,
      discount: 0,
      discountType: 'percent'
    })
  }
  productQuery.value = ''
}

const computeLineNet = (item: DraftQuoteItem) => {
  const gross = (Number(item.price) || 0) * (Number(item.quantity) || 0)
  const discPct = Math.min(100, Math.max(0, Number(item.discount) || 0))
  return Math.max(0, gross * (1 - discPct / 100))
}

const draftSubtotal = computed(() =>
  form.items.reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 0), 0)
)
const draftNetAfterItems = computed(() =>
  form.items.reduce((sum, it) => sum + computeLineNet(it), 0)
)
const draftTotal = computed(() =>
  Math.max(0, draftNetAfterItems.value - Math.max(0, Number(form.global_discount) || 0))
)
const draftTotalKhr = computed(() =>
  Math.round((draftTotal.value * activeExchangeRate.value) / 100) * 100
)

const filteredQuotes = computed(() => {
  const q = searchFilter.value.trim().toLowerCase()
  if (!q) return quotes.value
  return quotes.value.filter(
    (item) =>
      item.reference_no.toLowerCase().includes(q) ||
      item.customer_name.toLowerCase().includes(q) ||
      (item.customer_phone || '').toLowerCase().includes(q)
  )
})

const refreshList = async () => {
  if (!isFeatureEnabled('quotations')) return
  loading.value = true
  pageError.value = ''
  try {
    await Promise.all([fetchQuotes(), fetchExchangeRate().catch(() => null)])
  } catch (err: any) {
    pageError.value = err?.message || 'Could not load quotations.'
  } finally {
    loading.value = false
  }
}

onMounted(refreshList)

const submitQuote = async (openPrintAfter: boolean) => {
  if (saving.value || !form.items.length) return
  saving.value = true
  builderError.value = ''
  try {
    const created = await createQuote({
      customer_name: form.customer_name.trim() || 'Walk-in Client',
      customer_phone: form.customer_phone.trim(),
      customer_address: form.customer_address.trim(),
      valid_until: form.valid_until || undefined,
      notes: form.notes.trim(),
      global_discount: Number(form.global_discount) || 0,
      global_discount_type: 'fixed',
      items: form.items.map((it) => ({
        product_id: it.product_id,
        product_code: it.product_code,
        name: it.name,
        unit: it.unit,
        quantity: Number(it.quantity) || 1,
        price: Number(it.price) || 0,
        discount: Number(it.discount) || 0,
        discountType: 'percent'
      }))
    })
    showBuilder.value = false
    if (openPrintAfter) {
      await router.push(`/print/quote?id=${created.id}`)
    }
  } catch (err: any) {
    builderError.value = err?.message || 'Could not save quotation.'
  } finally {
    saving.value = false
  }
}

const loadIntoPos = async (quote: QuoteRecord) => {
  pendingPosQuote.value = quote
  await router.push('/pos')
}

const handleDelete = async (quote: QuoteRecord) => {
  const res = await showConfirm(`Delete quotation ${quote.reference_no}?`, 'Delete Quotation')
  if (!res.isConfirmed) return
  try {
    await deleteQuote(quote.id)
  } catch (err: any) {
    pageError.value = err?.message || 'Could not delete quotation.'
  }
}

const statusBadgeClass = (status: string) => {
  if (status === 'CONVERTED') return 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
  if (status === 'ACCEPTED') return 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
  if (status === 'CANCELLED') return 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
  return 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
}

const formatKhr = (val?: number | null) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(Number(val || 0)))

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
