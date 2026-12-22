<template>
  <div class="a5-invoice-root font-sans select-none space-y-6 print:space-y-0">
    <!-- Each page is an exact ISO A5 Portrait Sheet: 148mm x 210mm -->
    <div
      v-for="page in invoicePages"
      :key="page.pageNumber"
      class="a5-page-sheet mx-auto bg-white text-stone-900 flex flex-col justify-between text-[10px] leading-snug shadow-2xl print:shadow-none rounded-xl print:rounded-none overflow-hidden border border-stone-300 dark:border-stone-800 print:border-none"
      :class="{ 'a5-page-break': !page.isLast }"
      :style="{ '--inv-primary': invoiceAccent }"
    >
      <!-- TOP GEOMETRIC CRIMSON RIBBON -->
      <div class="a5-ribbon w-full shrink-0 overflow-hidden" aria-hidden="true">
        <svg viewBox="0 0 720 34" preserveAspectRatio="none" class="w-full h-[6.5mm] block">
          <rect x="0" y="0" width="720" height="34" :fill="invoiceAccent" />
          <polygon points="0,0 130,0 90,34 0,34" fill="#000000" fill-opacity="0.28" />
          <polygon points="130,0 260,0 215,34 90,34" fill="#FFFFFF" fill-opacity="0.06" />
          <polygon points="260,0 435,0 385,34 215,34" fill="#000000" fill-opacity="0.16" />
          <polygon points="435,0 590,0 545,34 385,34" fill="#FFFFFF" fill-opacity="0.08" />
          <polygon points="590,0 720,0 720,34 545,34" fill="#000000" fill-opacity="0.26" />
          <polygon points="170,34 320,0 365,34" fill="#FFFFFF" fill-opacity="0.05" />
          <polygon points="480,0 640,34 720,12 720,0" fill="#000000" fill-opacity="0.15" />
        </svg>
      </div>

      <!-- MAIN INNER CONTENT AREA -->
      <div class="a5-body flex-1 flex flex-col justify-between px-[7mm] pt-[4mm] pb-[3.5mm]">
        <!-- TOP BLOCK: HEADER + METADATA + TABLE -->
        <div>
          <!-- 1A. FULL HEADER (PAGE 1 ONLY) -->
          <template v-if="page.isFirst">
            <header class="flex items-start justify-between gap-3">
              <!-- Left: Authentic Gold Emblem + Khmer Wordmark -->
              <div class="shrink-0">
                <img
                  v-if="invoiceLogo"
                  :src="invoiceLogo"
                  :alt="storeNameKm || storeNameEn"
                  class="h-[13.5mm] w-auto max-w-[54mm] object-contain object-left"
                />
                <div v-else class="flex items-center gap-2">
                  <div
                    class="w-10 h-10 rounded-xl text-white flex items-center justify-center font-bold text-xs"
                    :style="{ backgroundColor: invoiceAccent }"
                  >
                    PK
                  </div>
                  <div>
                    <div class="text-base font-bold font-khmer leading-tight" :style="{ color: invoiceAccent }">
                      {{ storeNameKm }}
                    </div>
                    <div class="text-[9px] font-bold tracking-wider uppercase text-stone-600">
                      {{ storeNameEn }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- Right: Bilingual Title, Invoice/Quote ID & Scannable Code 128 Barcode -->
              <div class="text-right flex flex-col items-end">
                <h1 class="text-[17px] leading-none tracking-tight text-stone-900">
                  <span class="font-khmer font-extrabold">{{ isQuote ? 'សម្រង់តម្លៃ' : 'វិក្កយបត្រ' }}</span>
                  <span class="font-light text-stone-500 mx-1">/</span>
                  <span class="font-medium tracking-wide">{{ isQuote ? 'QUOTATION' : 'INVOICE' }}</span>
                </h1>

                <div class="mt-1.5 text-[9.5px] text-stone-800 flex items-baseline gap-1">
                  <span class="font-khmer font-bold">{{ isQuote ? 'លេខសម្រង់តម្លៃ' : 'លេខសម្គាល់វិក្កយបត្រ' }}</span>
                  <span class="text-stone-500">/</span>
                  <span class="font-semibold">{{ isQuote ? 'QUOTE ID:' : 'INVOICE ID:' }}</span>
                  <span class="font-mono font-bold text-stone-950 tracking-wide">
                    {{ invoiceId || '—' }}
                  </span>
                </div>

                <!-- Compact Scannable Code 128 Barcode -->
                <div v-if="invoiceId" class="mt-1 flex flex-col items-end">
                  <Barcode128
                    :value="String(invoiceId)"
                    :height="20"
                    svg-width="112px"
                    :show-text="false"
                  />
                </div>
              </div>
            </header>

            <!-- METADATA BLOCK (Left-aligned, matching boutique template) -->
            <section class="mt-2 flex items-end justify-between gap-2 text-[9.5px] text-stone-800">
              <div class="space-y-0.5">
                <div class="flex items-baseline gap-1.5">
                  <span class="font-khmer font-bold text-stone-900">កាលបរិច្ឆេទ /</span>
                  <span class="text-stone-700">Date:</span>
                  <span class="font-mono font-medium text-stone-950">
                    {{ invoiceDate }}{{ invoiceTime ? ` · ${invoiceTime}` : '' }}
                  </span>
                </div>
                <div class="flex items-baseline gap-1.5">
                  <span class="font-khmer font-bold text-stone-900">អតិថិជន /</span>
                  <span class="text-stone-700">Customer:</span>
                  <span class="font-semibold text-stone-950 font-khmer">{{ customerName }}</span>
                </div>
                <div class="flex items-baseline gap-1.5">
                  <span class="font-khmer font-bold text-stone-900">លេខទូរស័ព្ទ /</span>
                  <span class="text-stone-700">Tel:</span>
                  <span class="font-mono text-stone-900">{{ customerPhone || '' }}</span>
                </div>
                <div class="flex items-baseline gap-1.5">
                  <span class="font-khmer font-bold text-stone-900">អាសយដ្ឋាន /</span>
                  <span class="text-stone-700">Address:</span>
                  <span class="font-khmer text-stone-900">{{ customerAddress || '' }}</span>
                </div>
                <div v-if="isQuote && validUntil" class="flex items-baseline gap-1.5">
                  <span class="font-khmer font-bold text-stone-900">សុពលភាពដល់ /</span>
                  <span class="text-stone-700">Valid Until:</span>
                  <span class="font-mono font-semibold text-stone-950">{{ validUntil }}</span>
                </div>
              </div>

              <div v-if="invoicePages.length > 1" class="text-[8.5px] font-mono font-bold text-stone-500">
                Page {{ page.pageNumber }} / {{ invoicePages.length }}
              </div>
            </section>
          </template>

          <!-- 1B. COMPACT CONTINUATION HEADER (PAGES 2+) -->
          <header
            v-else
            class="flex items-center justify-between gap-3 pb-2 border-b"
            :style="{ borderColor: invoiceAccent }"
          >
            <div class="flex items-center gap-2">
              <img
                v-if="invoiceLogo"
                :src="invoiceLogo"
                :alt="storeNameKm || storeNameEn"
                class="h-[8mm] w-auto max-w-[34mm] object-contain object-left"
              />
              <span v-else class="font-khmer font-bold text-xs" :style="{ color: invoiceAccent }">
                {{ storeNameKm }}
              </span>
            </div>

            <div class="text-right text-[9px] text-stone-700">
              <div>
                <span class="font-khmer font-bold">{{ isQuote ? 'សម្រង់តម្លៃ' : 'វិក្កយបត្រ' }}</span> /
                <span class="font-semibold">{{ isQuote ? 'QUOTE ID:' : 'INVOICE ID:' }}</span>
                <span class="font-mono font-bold text-stone-950 ml-1">{{ invoiceId || '—' }}</span>
              </div>
              <div class="text-[8.5px] font-mono text-stone-500">
                {{ customerName }} · Page {{ page.pageNumber }} / {{ invoicePages.length }}
              </div>
            </div>
          </header>

          <!-- 2. PRODUCT TABLE -->
          <section class="mt-2.5">
            <table class="a5-items-table w-full border-collapse text-[9.5px]">
              <thead>
                <tr
                  class="text-white"
                  :style="{ backgroundColor: invoiceAccent }"
                >
                  <th class="a5-th w-[8.5mm] text-center">
                    <div class="font-khmer font-bold leading-tight">លរ</div>
                    <div class="text-[8px] font-medium opacity-95">№</div>
                  </th>
                  <th class="a5-th text-left px-2">
                    <div class="font-khmer font-bold leading-tight">បរិយាយ</div>
                    <div class="text-[8px] font-medium opacity-95">Description</div>
                  </th>
                  <th class="a5-th w-[15.5mm] text-center">
                    <div class="font-khmer font-bold leading-tight">ចំនួន</div>
                    <div class="text-[8px] font-medium opacity-95">Qty</div>
                  </th>
                  <th class="a5-th w-[17.5mm] text-right px-1.5">
                    <div class="font-khmer font-bold leading-tight">តម្លៃ</div>
                    <div class="text-[8px] font-medium opacity-95">Price</div>
                  </th>
                  <th class="a5-th w-[18.5mm] text-right px-1.5">
                    <div class="font-khmer font-bold leading-tight">បញ្ចុះតម្លៃ</div>
                    <div class="text-[8px] font-medium opacity-95">Discount</div>
                  </th>
                  <th class="a5-th w-[19.5mm] text-right px-1.5">
                    <div class="font-khmer font-bold leading-tight">សរុប</div>
                    <div class="text-[8px] font-medium opacity-95">Total</div>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in page.rows"
                  :key="row.rowNumber"
                  class="a5-tr"
                >
                  <td class="a5-td a5-td-num text-center font-mono text-[9px] text-stone-700">
                    {{ row.rowNumber }}
                  </td>
                  <td class="a5-td a5-td-desc px-2">
                    <template v-if="row.item">
                      <span class="font-khmer font-semibold text-stone-950 leading-tight">
                        <span v-if="row.item.code" class="font-mono text-[8.5px] text-stone-600 mr-1">{{ row.item.code }}</span>{{ row.item.name }}
                      </span>
                    </template>
                  </td>
                  <td class="a5-td text-center font-mono tabular-nums whitespace-nowrap text-stone-900 px-1">
                    <template v-if="row.item">
                      {{ row.item.formattedQty }} <span class="font-khmer text-[8.5px]">{{ row.item.unitLabel }}</span>
                    </template>
                  </td>
                  <td class="a5-td text-right font-mono tabular-nums whitespace-nowrap text-stone-900 px-1.5">
                    <template v-if="row.item">
                      ${{ row.item.price.toFixed(2) }}
                    </template>
                  </td>
                  <td class="a5-td text-right font-mono tabular-nums whitespace-nowrap text-stone-700 px-1.5">
                    <template v-if="row.item">
                      {{ row.item.discountDisplay }}
                    </template>
                  </td>
                  <td class="a5-td text-right font-mono font-bold tabular-nums whitespace-nowrap text-stone-950 px-1.5">
                    <template v-if="row.item">
                      ${{ row.item.subtotal.toFixed(2) }}
                    </template>
                  </td>
                </tr>
              </tbody>
            </table>
          </section>
        </div>

        <!-- BOTTOM BLOCK A: CONTINUATION NOTICE (NON-FINAL PAGES) -->
        <div
          v-if="!page.isLast"
          class="pt-2 flex items-center justify-between text-[8.5px] text-stone-500 border-t border-stone-200"
        >
          <span class="font-mono">{{ invoiceId }} · {{ storePhone }}</span>
          <span class="font-semibold text-stone-700">
            Continued on Page {{ page.pageNumber + 1 }} of {{ invoicePages.length }} →
          </span>
        </div>

        <!-- BOTTOM BLOCK B: ABA PAY QR + 4-BAR SUMMARY + FOOTER (FINAL PAGE ONLY) -->
        <div v-else class="a5-bottom-block mt-3 space-y-3">
          <!-- PAYMENT QR (LEFT) + 4 STACKED SUMMARY BARS (RIGHT) -->
          <div class="flex items-start justify-between gap-5">
            <!-- Left: Verified ABA Pay QR Card (Invoices) OR Quotation Validity Box (Quotes) -->
            <div class="shrink-0">
              <div
                v-if="isQuote"
                class="w-[46mm] p-2.5 rounded-xl border bg-stone-50/90 space-y-1.5 text-[8.5px] leading-snug"
                :style="{ borderColor: invoiceAccent }"
              >
                <div class="font-bold uppercase tracking-wider text-[8px]" :style="{ color: invoiceAccent }">
                  សម្រង់តម្លៃ · QUOTATION NOTICE
                </div>
                <p v-if="validUntil" class="font-mono text-stone-800">
                  Valid Until: <span class="font-bold">{{ validUntil }}</span>
                </p>
                <p v-if="quoteNotes" class="text-stone-700 font-khmer whitespace-pre-line line-clamp-3">
                  {{ quoteNotes }}
                </p>
                <p class="text-[7.8px] text-stone-500 leading-relaxed">
                  Price estimate only — not a final tax invoice. Stock is not reserved until order confirmation.
                </p>
              </div>
              <div v-else-if="primaryPaymentQr?.qrAssetUrl" class="w-[33mm]">
                <img
                  :src="primaryPaymentQr.qrAssetUrl"
                  :alt="`${primaryPaymentQr.provider} - ${primaryPaymentQr.accountName}`"
                  class="w-full h-auto object-contain block"
                />
              </div>
              <div v-else class="w-[33mm] min-h-[28mm]" />
            </div>

            <!-- Right: 4 Stacked Crimson Label + Soft Gray Value Bars -->
            <div class="flex-1 max-w-[78mm] ml-auto space-y-[2.2mm]">
              <!-- Row 1: Total (Subtotal) -->
              <div class="flex items-stretch gap-1.5">
                <div
                  class="w-[36mm] shrink-0 px-2.5 py-1 text-white flex flex-col justify-center"
                  :style="{ backgroundColor: invoiceAccent }"
                >
                  <span class="font-khmer font-bold text-[9px] leading-tight">សរុប</span>
                  <span class="text-[8px] font-medium leading-tight opacity-95">Total</span>
                </div>
                <div class="flex-1 bg-[#E5E5E5] px-2.5 py-1 flex items-center justify-end font-mono font-bold text-[10.5px] tabular-nums text-stone-900">
                  ${{ subtotalUSD.toFixed(2) }}
                </div>
              </div>

              <!-- Row 2: Discount -->
              <div class="flex items-stretch gap-1.5">
                <div
                  class="w-[36mm] shrink-0 px-2.5 py-1 text-white flex flex-col justify-center"
                  :style="{ backgroundColor: invoiceAccent }"
                >
                  <span class="font-khmer font-bold text-[9px] leading-tight">ការបញ្ចុះតម្លៃ</span>
                  <span class="text-[8px] font-medium leading-tight opacity-95">Discount</span>
                </div>
                <div class="flex-1 bg-[#E5E5E5] px-2.5 py-1 flex items-center justify-end font-mono font-bold text-[10.5px] tabular-nums text-stone-900">
                  {{ discountTotalUSD > 0 ? `-$${discountTotalUSD.toFixed(2)}` : '$0.00' }}
                </div>
              </div>

              <!-- Row 3: Grand Total (USD) -->
              <div class="flex items-stretch gap-1.5">
                <div
                  class="w-[36mm] shrink-0 px-2.5 py-1 text-white flex flex-col justify-center"
                  :style="{ backgroundColor: invoiceAccent }"
                >
                  <span class="font-khmer font-bold text-[9px] leading-tight">សរុបទឹកប្រាក់</span>
                  <span class="text-[8px] font-medium leading-tight opacity-95">Grand Total</span>
                </div>
                <div class="flex-1 bg-[#E5E5E5] px-2.5 py-1 flex items-center justify-end font-mono font-extrabold text-[11.5px] tabular-nums text-stone-950">
                  ${{ totalUSD.toFixed(2) }}
                </div>
              </div>

              <!-- Row 4: Grand Total In Riel (KHR) -->
              <div class="flex items-stretch gap-1.5">
                <div
                  class="w-[36mm] shrink-0 px-2.5 py-1 text-white flex flex-col justify-center"
                  :style="{ backgroundColor: invoiceAccent }"
                >
                  <span class="font-khmer font-bold text-[9px] leading-tight">សរុបទឹកប្រាក់ជារៀល</span>
                  <span class="text-[8px] font-medium leading-tight opacity-95">Grand Total In Riel</span>
                </div>
                <div class="flex-1 bg-[#E5E5E5] px-2.5 py-1 flex items-center justify-end font-mono font-extrabold text-[11px] tabular-nums text-stone-950">
                  ៛{{ formattedTotalKHR }}
                </div>
              </div>

              <!-- Subtle Conditional Line ONLY for Exchanges, Unpaid Balance, or Cash Change (Invoices only) -->
              <div
                v-if="!isQuote && hasSpecialSettlementNote"
                class="pt-0.5 text-[8px] text-stone-600 flex flex-wrap items-center justify-end gap-x-2.5 gap-y-0.5 font-mono tabular-nums"
              >
                <template v-if="settlement.isExchange">
                  <span v-if="invoiceData?.replaces_reference_no">
                    Exchange of {{ invoiceData.replaces_reference_no }}
                  </span>
                  <span>Credit: ${{ settlement.transferredUSD.toFixed(2) }}</span>
                  <span>Top-up: ${{ settlement.additionalUSD.toFixed(2) }}</span>
                  <span class="font-bold text-stone-800">
                    <span>Total Settled ({{ settlement.paymentStatus }}):</span> ${{ settlement.totalSettledUSD.toFixed(2) }}
                  </span>
                  <span>Balance: ${{ balanceUSD.toFixed(2) }}</span>
                </template>
                <template v-else>
                  <span v-if="changeUSD > 0">
                    Paid: ${{ paidUSD.toFixed(2) }} · Change: ${{ changeUSD.toFixed(2) }}
                  </span>
                  <span v-if="balanceUSD > 0" class="font-bold" :style="{ color: invoiceAccent }">
                    Paid: ${{ paidUSD.toFixed(2) }} · Balance Due: ${{ balanceUSD.toFixed(2) }}
                  </span>
                </template>
              </div>
            </div>
          </div>

          <!-- FOOTER: THANK YOU + PHONE & ADDRESS + CASHIER -->
          <footer class="pt-1 space-y-1.5">
            <p class="text-[9.5px] font-extrabold tracking-wide uppercase text-stone-900">
              {{ storeConfig.invoice.footerNote || 'THANK YOU FOR YOUR BUSINESS!' }}
            </p>

            <div class="flex items-center justify-between gap-2 text-[8.2px] text-stone-800">
              <div class="flex items-center gap-2.5 min-w-0">
                <!-- Phone -->
                <div v-if="storePhone" class="inline-flex items-center gap-1 shrink-0">
                  <span class="w-3.5 h-3.5 rounded-full border border-stone-500 inline-flex items-center justify-center shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-2 h-2 text-stone-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </span>
                  <span class="font-mono font-medium">{{ storePhone }}</span>
                </div>

                <!-- Address -->
                <div v-if="storeAddress" class="inline-flex items-center gap-1 min-w-0">
                  <span class="w-3.5 h-3.5 rounded-full border border-stone-500 inline-flex items-center justify-center shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" class="w-2 h-2 text-stone-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </span>
                  <span class="font-khmer leading-tight truncate">{{ storeAddress }}</span>
                </div>
              </div>

              <!-- Cashier / Prepared By -->
              <div class="shrink-0 text-right whitespace-nowrap">
                <span class="text-stone-600">{{ isQuote ? 'Prepared by:' : 'Cashier:' }}</span>
                <span class="font-semibold text-stone-900 ml-1">{{ cashierName }}</span>
              </div>
            </div>
          </footer>
        </div>
      </div>

      <!-- BOTTOM GEOMETRIC CRIMSON RIBBON -->
      <div class="a5-ribbon w-full shrink-0 overflow-hidden" aria-hidden="true">
        <svg viewBox="0 0 720 38" preserveAspectRatio="none" class="w-full h-[7mm] block">
          <rect x="0" y="0" width="720" height="38" :fill="invoiceAccent" />
          <polygon points="0,0 165,0 120,38 0,38" fill="#000000" fill-opacity="0.26" />
          <polygon points="165,0 315,0 265,38 120,38" fill="#FFFFFF" fill-opacity="0.06" />
          <polygon points="315,0 490,0 440,38 265,38" fill="#000000" fill-opacity="0.18" />
          <polygon points="490,0 620,0 575,38 440,38" fill="#FFFFFF" fill-opacity="0.08" />
          <polygon points="620,0 720,0 720,38 575,38" fill="#000000" fill-opacity="0.28" />
          <polygon points="60,38 220,0 260,38" fill="#FFFFFF" fill-opacity="0.04" />
          <polygon points="520,38 670,0 720,38" fill="#000000" fill-opacity="0.16" />
        </svg>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import Decimal from 'decimal.js'
import { computed } from 'vue'
import { storeConfig } from '~/config/store.config'
import { useStoreBranding } from '~/composables/useStoreBranding'
import { receiptSettlementSummary } from '~/utils/saleWorkflow'

const SINGLE_PAGE_MAX = 12
const FIRST_PAGE_MULTI_MAX = 18
const MIDDLE_PAGE_MAX = 22
const LAST_PAGE_MAX = 14

const props = withDefaults(defineProps<{
  invoiceData?: any
  exchangeRate?: number
  documentType?: 'invoice' | 'quote'
}>(), {
  invoiceData: () => ({}),
  exchangeRate: 4100,
  documentType: 'invoice'
})

const isQuote = computed(() => props.documentType === 'quote')
const validUntil = computed(() => props.invoiceData?.valid_until || props.invoiceData?.validUntil || '')
const quoteNotes = computed(() => props.invoiceData?.notes || '')

const { storeNameEn, storeNameKm, storePhone, storeAddress, invoiceLogo, theme } = useStoreBranding()

// Deep boutique crimson matching the official template (respects Platform Owner primary override if customized)
const invoiceAccent = computed(() => {
  const configured = theme.value.primary
  if (!configured || configured.toUpperCase() === '#8B263E') {
    return '#7A0B11'
  }
  return configured
})

const verifiedPaymentQrs = computed(() => {
  return (storeConfig.invoice.paymentQrCodes || []).filter(qr => qr.isVerified)
})

const primaryPaymentQr = computed(() => verifiedPaymentQrs.value[0] || null)

// Invoice Metadata strictly from the real transaction
const invoiceId = computed(() => {
  return props.invoiceData?.reference_no || props.invoiceData?.invoiceNo || props.invoiceData?.id || ''
})

const invoiceDate = computed(() => {
  if (props.invoiceData?.createdAt) {
    try {
      return new Date(props.invoiceData.createdAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Phnom_Penh' })
    } catch {}
  }
  return props.invoiceData?.date || new Date().toLocaleDateString('en-GB', { timeZone: 'Asia/Phnom_Penh' })
})

const invoiceTime = computed(() => {
  if (props.invoiceData?.createdAt) {
    return new Date(props.invoiceData.createdAt).toLocaleTimeString('en-GB', {
      timeZone: 'Asia/Phnom_Penh',
      hour: '2-digit',
      minute: '2-digit'
    })
  }
  return props.invoiceData?.time || ''
})

const customerName = computed(() => {
  return props.invoiceData?.customer_name || props.invoiceData?.customerName || 'Walk-in Client'
})

const customerPhone = computed(() => {
  return props.invoiceData?.customer_phone || props.invoiceData?.customerPhone || ''
})

const customerAddress = computed(() => {
  return props.invoiceData?.customer_address || props.invoiceData?.customerAddress || ''
})

const cashierName = computed(() => {
  return props.invoiceData?.created_by || props.invoiceData?.cashierName || 'Staff'
})

const currentExchangeRate = computed(() => {
  return Number(props.invoiceData?.exchange_rate ?? props.invoiceData?.exchangeRate) || Number(props.exchangeRate) || 4100
})

interface FormattedLineItem {
  name: string
  code: string
  price: number
  quantity: number
  formattedQty: string
  unitLabel: string
  discountDisplay: string
  subtotal: number
}

interface InvoiceTableRow {
  rowNumber: number
  item: FormattedLineItem | null
}

interface InvoicePage {
  pageNumber: number
  isFirst: boolean
  isLast: boolean
  rows: InvoiceTableRow[]
}

const lineItems = computed<FormattedLineItem[]>(() => {
  const items = props.invoiceData?.items || []
  return items.map((item: any) => {
    const qty = Number(item.quantity) || 1
    const price = Number(item.price) || 0
    let discountAmount = 0
    let discountDisplay = ''

    if (item.discount && item.discount > 0) {
      if (item.discountType === 'percent') {
        discountAmount = (price * qty * item.discount) / 100
        discountDisplay = `${item.discount}%`
      } else {
        discountAmount = Math.min(price * qty, Number(item.discount))
        discountDisplay = `$${discountAmount.toFixed(2)}`
      }
    }

    const subtotal = Number(item.net_line_total ?? Math.max(0, (price * qty) - discountAmount))

    let unitLabel = item.unit || 'm'
    if (unitLabel === 'kben' || unitLabel === 'KB') unitLabel = 'ក្បិន'
    else if (unitLabel === 'm' || unitLabel === 'Meter') unitLabel = 'ម៉ែត្រ'
    else if (unitLabel === 'pcs' || unitLabel === 'Piece' || unitLabel === 'PC') unitLabel = 'ដុំ'
    else if (unitLabel === 'roll' || unitLabel === 'Roll') unitLabel = 'រមូរ'

    const formattedQty = Number.isInteger(qty) ? String(qty) : qty.toFixed(2)

    return {
      name: item.name || 'Silk Fabric',
      code: item.code || item.product_code || '',
      price,
      quantity: qty,
      formattedQty,
      unitLabel,
      discountDisplay: discountDisplay || '—',
      subtotal
    }
  })
})

// True multi-page A5 sheet pagination:
// - 0..12 items: 1 exact A5 sheet padded to 12 numbered rows
// - 13+ items: discrete A5 sheets (Page 1 up to 18 rows, middle pages up to 22 rows, final page up to 14 rows + Totals & ABA QR)
const invoicePages = computed<InvoicePage[]>(() => {
  const items = lineItems.value
  if (items.length <= SINGLE_PAGE_MAX) {
    const rows: InvoiceTableRow[] = Array.from({ length: SINGLE_PAGE_MAX }, (_, i) => ({
      rowNumber: i + 1,
      item: items[i] || null
    }))
    return [{ pageNumber: 1, isFirst: true, isLast: true, rows }]
  }

  const pages: InvoicePage[] = []
  const firstCount = items.length <= FIRST_PAGE_MULTI_MAX ? SINGLE_PAGE_MAX : FIRST_PAGE_MULTI_MAX

  const sliceToRows = (start: number, count: number): InvoiceTableRow[] =>
    Array.from({ length: count }, (_, idx) => ({
      rowNumber: start + idx + 1,
      item: items[start + idx] || null
    }))

  pages.push({
    pageNumber: 1,
    isFirst: true,
    isLast: false,
    rows: sliceToRows(0, firstCount)
  })

  let cursor = firstCount
  while (items.length - cursor > LAST_PAGE_MAX) {
    const remaining = items.length - cursor
    // Leave at least 1 row for the final page so Totals never sit below an empty table
    const take = Math.min(MIDDLE_PAGE_MAX, remaining - 1)
    pages.push({
      pageNumber: pages.length + 1,
      isFirst: false,
      isLast: false,
      rows: sliceToRows(cursor, take)
    })
    cursor += take
  }

  pages.push({
    pageNumber: pages.length + 1,
    isFirst: false,
    isLast: true,
    rows: sliceToRows(cursor, items.length - cursor)
  })

  return pages
})

// Financial Calculations
const subtotalUSD = computed(() => {
  if (props.invoiceData?.subtotal !== undefined) return Number(props.invoiceData.subtotal)
  return lineItems.value.reduce((acc, it) => acc + (it.price * it.quantity), 0)
})

const discountTotalUSD = computed(() => {
  if (props.invoiceData?.exchange_rate && props.invoiceData?.total !== undefined) {
    return Decimal.max(0, new Decimal(subtotalUSD.value).minus(props.invoiceData.total)).toDecimalPlaces(2).toNumber()
  }
  if (props.invoiceData?.itemDiscounts !== undefined || props.invoiceData?.globalDiscount !== undefined) {
    return (Number(props.invoiceData.itemDiscounts) || 0) + (Number(props.invoiceData.globalDiscount) || 0)
  }
  const gross = lineItems.value.reduce((acc, it) => acc + (it.price * it.quantity), 0)
  const net = lineItems.value.reduce((acc, it) => acc + it.subtotal, 0)
  return Math.max(0, gross - net)
})

const totalUSD = computed(() => {
  if (props.invoiceData?.total !== undefined) return Number(props.invoiceData.total)
  if (props.invoiceData?.grand_total !== undefined) return Number(props.invoiceData.grand_total)
  return Math.max(0, subtotalUSD.value - discountTotalUSD.value)
})

const formattedTotalKHR = computed(() => {
  const riel = props.invoiceData?.totalKHR ?? new Decimal(totalUSD.value).times(currentExchangeRate.value).toDecimalPlaces(0).toNumber()
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(Math.round(Number(riel) || 0))
})

const settlement = computed(() => receiptSettlementSummary({
  ...props.invoiceData,
  total: totalUSD.value,
}))

const paidUSD = computed(() => settlement.value.paidDisplayUSD)
const changeUSD = computed(() => settlement.value.changeUSD)
const balanceUSD = computed(() => settlement.value.balanceDueUSD)

const hasSpecialSettlementNote = computed(() => {
  return settlement.value.isExchange || changeUSD.value > 0 || balanceUSD.value > 0
})
</script>

<style scoped>
/* ISO A5 Portrait: exact 148mm x 210mm per sheet */
.a5-page-sheet {
  width: 148mm;
  height: 210mm;
  box-sizing: border-box;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.a5-page-break {
  page-break-after: always;
  break-after: page;
}

.a5-items-table {
  border: 1px solid var(--inv-primary, #7A0B11);
}

.a5-th {
  padding: 3.5px 4px;
  font-size: 9px;
  border-bottom: 1px solid var(--inv-primary, #7A0B11);
}

.a5-tr {
  height: 6.1mm;
  break-inside: avoid;
}

.a5-td {
  border-top: 1px solid var(--inv-primary, #7A0B11);
  padding-top: 2px;
  padding-bottom: 2px;
  vertical-align: middle;
}

.a5-td-num {
  border-right: 1px solid var(--inv-primary, #7A0B11);
}

.a5-td-desc {
  border-right: 1px solid var(--inv-primary, #7A0B11);
}

.a5-bottom-block {
  break-inside: avoid;
}

@media print {
  .a5-invoice-root {
    background: #FFFFFF !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .a5-page-sheet {
    width: 148mm !important;
    height: 210mm !important;
    margin: 0 !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    border: none !important;
  }
}
</style>
