<template>
  <div class="p-4 md:p-8 min-h-full flex flex-col bg-[#F6F3EE] dark:bg-[#121013] text-stone-800 dark:text-stone-200 space-y-6">
    <!-- Access Restricted Card for Non-Owners -->
    <div v-if="!isPlatformOwner" class="flex-1 flex items-center justify-center py-12">
      <div class="w-full max-w-md bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/80 dark:border-stone-800 shadow-sm p-8 text-center space-y-4">
        <div class="w-14 h-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 flex items-center justify-center text-rose-600 dark:text-rose-400">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <div class="space-y-1">
          <h1 class="text-lg font-bold text-stone-900 dark:text-stone-100">Access Restricted</h1>
          <p class="text-xs sm:text-sm text-stone-500 dark:text-stone-400">
            The Platform Control Panel is restricted to Platform Owner accounts.
          </p>
        </div>
        <NuxtLink
          to="/dashboard"
          class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#8B263E] hover:bg-[#721F32] text-white text-xs font-bold shadow-xs transition btn-press"
        >
          Return to Dashboard
        </NuxtLink>
      </div>
    </div>

    <!-- Platform Owner Control Panel -->
    <template v-else>
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200/80 dark:border-stone-800">
        <div>
          <div class="flex items-center gap-2.5">
            <h1 class="text-xl md:text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              Platform Control Panel
            </h1>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#C5A059]/15 text-[#C5A059] border border-[#C5A059]/30">
              {{ planLabel }}
            </span>
          </div>
          <p class="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
            Manage store licensing modules, feature flags, and live white-label branding.
          </p>
        </div>

        <!-- Tab Switcher -->
        <div class="inline-flex p-1 rounded-2xl bg-white dark:bg-[#1C181C] border border-stone-200/80 dark:border-stone-800 shadow-xs self-start sm:self-auto">
          <button
            type="button"
            @click="activeTab = 'modules'"
            :class="activeTab === 'modules'
              ? 'bg-[#8B263E] text-white shadow-xs'
              : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'"
            class="px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Modules &amp; Licensing
          </button>
          <button
            type="button"
            @click="activeTab = 'branding'"
            :class="activeTab === 'branding'
              ? 'bg-[#8B263E] text-white shadow-xs'
              : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'"
            class="px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Store Branding &amp; Theme
          </button>
        </div>
      </div>

      <!-- Inline Feedback Banner -->
      <div
        v-if="statusBanner"
        role="status"
        :class="statusBanner.type === 'error'
          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300'
          : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-300'"
        class="px-4 py-3 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3"
      >
        <span>{{ statusBanner.message }}</span>
        <button type="button" @click="statusBanner = null" class="opacity-70 hover:opacity-100 cursor-pointer text-xs font-bold">
          Dismiss
        </button>
      </div>

      <!-- TAB 1: MODULES & LICENSING PLANS -->
      <div v-if="activeTab === 'modules'" class="space-y-6">
        <!-- Quick Plan Presets -->
        <div class="bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/70 dark:border-stone-800/80 shadow-xs p-5 md:p-6 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-bold text-stone-900 dark:text-stone-100">Licensing Plan Presets</h2>
              <p class="text-xs text-stone-500 dark:text-stone-400">
                Apply a preset tier or customize individual modules below.
              </p>
            </div>
            <span class="text-xs font-mono text-stone-400">
              {{ enabledModuleCount }} / {{ moduleDefinitions.length }} Modules Enabled
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              v-for="preset in planPresets"
              :key="preset.id"
              type="button"
              @click="applyPlanPreset(preset.id)"
              :class="selectedPlan === preset.id
                ? 'border-[#8B263E] bg-[#8B263E]/10 dark:bg-[#8B263E]/20 ring-1 ring-[#8B263E]/30'
                : 'border-stone-200/80 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/50 hover:border-[#C5A059]'"
              class="text-left p-4 rounded-2xl border transition cursor-pointer space-y-1.5"
            >
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold text-stone-900 dark:text-stone-100">{{ preset.name }}</span>
                <span
                  v-if="selectedPlan === preset.id"
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#8B263E] text-white"
                >
                  Selected
                </span>
              </div>
              <p class="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                {{ preset.description }}
              </p>
            </button>
          </div>
        </div>

        <!-- 8 Module Toggle Cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            v-for="mod in moduleDefinitions"
            :key="mod.key"
            class="bg-white dark:bg-[#1C181C] rounded-2xl border border-stone-200/70 dark:border-stone-800/80 shadow-xs p-5 flex items-start justify-between gap-4 transition"
          >
            <div class="space-y-1 min-w-0">
              <div class="flex items-center gap-2">
                <h3 class="text-sm font-bold text-stone-900 dark:text-stone-100">{{ mod.title }}</h3>
                <span
                  :class="featureDraft[mod.key]
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400 border-stone-200 dark:border-stone-700'"
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border"
                >
                  {{ featureDraft[mod.key] ? 'ON' : 'OFF' }}
                </span>
              </div>
              <p class="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                {{ mod.description }}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              :aria-checked="featureDraft[mod.key]"
              :aria-label="`Toggle ${mod.title}`"
              @click="toggleModule(mod.key)"
              :class="featureDraft[mod.key] ? 'bg-[#8B263E]' : 'bg-stone-300 dark:bg-stone-700'"
              class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#C5A059]"
            >
              <span
                :class="featureDraft[mod.key] ? 'translate-x-5' : 'translate-x-0'"
                class="pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200"
              ></span>
            </button>
          </div>
        </div>

        <!-- Save Bar -->
        <div class="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            @click="resetFeatureDraft"
            :disabled="savingFeatures"
            class="px-5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-bold transition cursor-pointer disabled:opacity-50"
          >
            Reset Changes
          </button>
          <button
            type="button"
            @click="handleSaveFeatures"
            :disabled="savingFeatures"
            class="px-6 py-2.5 rounded-xl bg-[#8B263E] hover:bg-[#721F32] text-white text-xs font-bold shadow-sm transition btn-press cursor-pointer disabled:opacity-50"
          >
            {{ savingFeatures ? 'Saving...' : 'Save Module Configuration' }}
          </button>
        </div>
      </div>

      <!-- TAB 2: STORE BRANDING & THEME -->
      <div v-else class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <!-- Left Column: Form Controls -->
        <div class="xl:col-span-7 space-y-6">
          <!-- Logo & Store Identity -->
          <div class="bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/70 dark:border-stone-800/80 shadow-xs p-5 md:p-6 space-y-5">
            <div class="border-b border-stone-200/70 dark:border-stone-800 pb-3">
              <h2 class="text-sm font-bold text-stone-900 dark:text-stone-100">Store Identity &amp; Logo</h2>
              <p class="text-xs text-stone-500 dark:text-stone-400">
                Shown in the sidebar, login screen, A5 invoices, and 80mm thermal receipts.
              </p>
            </div>

            <!-- Logo Upload -->
            <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <div class="w-20 h-20 rounded-2xl bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 flex items-center justify-center overflow-hidden p-2 shrink-0">
                <img
                  v-if="effectivePreviewLogo"
                  :src="effectivePreviewLogo"
                  alt="Store Logo Preview"
                  class="max-w-full max-h-full object-contain"
                />
                <span v-else class="text-xs font-bold text-stone-400">No Logo</span>
              </div>
              <div class="space-y-2 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <label class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-bold cursor-pointer hover:opacity-90 transition">
                    <span>Upload Logo</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      class="hidden"
                      @change="handleLogoUpload"
                    />
                  </label>
                  <button
                    type="button"
                    @click="resetLogoToDefault"
                    class="px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-semibold transition cursor-pointer"
                  >
                    Reset to Default Logo
                  </button>
                </div>
                <p class="text-[11px] text-stone-400">PNG, JPG, or WebP up to 1MB.</p>
                <p v-if="logoError" class="text-[11px] text-rose-500 font-semibold">{{ logoError }}</p>
              </div>
            </div>

            <!-- Identity Inputs -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Store Name (English)
                </label>
                <input
                  v-model="brandingDraft.nameEn"
                  type="text"
                  placeholder="PIDAN KHMER SILK"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-stone-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition"
                />
              </div>

              <div>
                <label class="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Store Name (Khmer)
                </label>
                <input
                  v-model="brandingDraft.nameKm"
                  type="text"
                  placeholder="ពិដានសូត្រខ្មែរ"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-stone-100 text-xs font-khmer focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Phone Number
                </label>
                <input
                  v-model="brandingDraft.phone"
                  type="text"
                  placeholder="089616363"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-stone-100 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition"
                />
              </div>

              <div class="sm:col-span-2">
                <label class="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Khmer Physical Address
                </label>
                <textarea
                  v-model="brandingDraft.addressKm"
                  rows="2"
                  placeholder="បុរីវិមានភ្នំពេញ..."
                  class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-stone-100 text-xs font-khmer focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition"
                ></textarea>
              </div>
            </div>
          </div>

          <!-- Theme Color Picker -->
          <div class="bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/70 dark:border-stone-800/80 shadow-xs p-5 md:p-6 space-y-5">
            <div class="border-b border-stone-200/70 dark:border-stone-800 pb-3">
              <h2 class="text-sm font-bold text-stone-900 dark:text-stone-100">Boutique Color Palette</h2>
              <p class="text-xs text-stone-500 dark:text-stone-400">
                Choose a curated boutique palette or enter custom hex colors.
              </p>
            </div>

            <!-- Curated Presets -->
            <div class="flex flex-wrap gap-2">
              <button
                v-for="palette in colorPresets"
                :key="palette.name"
                type="button"
                @click="applyColorPreset(palette)"
                :class="isActivePalette(palette)
                  ? 'border-stone-900 dark:border-white ring-2 ring-[#C5A059]/40'
                  : 'border-stone-200 dark:border-stone-700 hover:border-stone-400'"
                class="inline-flex items-center gap-2 px-3 py-2 rounded-xl border bg-stone-50/60 dark:bg-stone-900/60 text-xs font-semibold text-stone-800 dark:text-stone-200 transition cursor-pointer"
              >
                <span class="flex items-center -space-x-1">
                  <span class="w-4 h-4 rounded-full border border-white dark:border-stone-900 shadow-2xs" :style="{ backgroundColor: palette.primary }"></span>
                  <span class="w-4 h-4 rounded-full border border-white dark:border-stone-900 shadow-2xs" :style="{ backgroundColor: palette.accent }"></span>
                </span>
                <span>{{ palette.name }}</span>
              </button>
            </div>

            <!-- Custom Hex Pickers -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Primary Color
                </label>
                <div class="flex items-center gap-2">
                  <input
                    v-model="brandingDraft.primaryColor"
                    type="color"
                    class="w-10 h-10 rounded-xl border border-stone-200 dark:border-stone-700 cursor-pointer bg-transparent p-0.5 shrink-0"
                  />
                  <input
                    v-model="brandingDraft.primaryColor"
                    type="text"
                    maxlength="7"
                    placeholder="#8B263E"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-stone-100 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1.5">
                  Accent Color
                </label>
                <div class="flex items-center gap-2">
                  <input
                    v-model="brandingDraft.accentColor"
                    type="color"
                    class="w-10 h-10 rounded-xl border border-stone-200 dark:border-stone-700 cursor-pointer bg-transparent p-0.5 shrink-0"
                  />
                  <input
                    v-model="brandingDraft.accentColor"
                    type="text"
                    maxlength="7"
                    placeholder="#C5A059"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-950/50 text-stone-900 dark:text-stone-100 text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#C5A059]/40 focus:border-[#C5A059] transition"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Save Branding Actions -->
          <div class="flex items-center justify-end gap-3">
            <button
              type="button"
              @click="resetBrandingDraft"
              :disabled="savingBranding"
              class="px-5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              Reset Changes
            </button>
            <button
              type="button"
              @click="handleSaveBranding"
              :disabled="savingBranding"
              class="px-6 py-2.5 rounded-xl bg-[#8B263E] hover:bg-[#721F32] text-white text-xs font-bold shadow-sm transition btn-press cursor-pointer disabled:opacity-50"
            >
              {{ savingBranding ? 'Saving...' : 'Save Branding & Theme' }}
            </button>
          </div>
        </div>

        <!-- Right Column: Live Mini Preview Card -->
        <div class="xl:col-span-5 xl:sticky xl:top-6">
          <div class="bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/70 dark:border-stone-800/80 shadow-xs p-5 space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Live Brand Preview
              </h2>
              <span class="text-[10px] font-mono text-stone-400">Real-Time</span>
            </div>

            <!-- Simulated Mini App / Invoice Header -->
            <div class="rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden bg-[#F6F3EE] dark:bg-[#121013]">
              <!-- Simulated Sidebar / Brand Strip -->
              <div class="p-4 flex items-center gap-3 text-white" :style="{ backgroundColor: previewPrimary }">
                <div class="w-11 h-11 rounded-xl bg-white/95 p-1 flex items-center justify-center shrink-0 shadow-xs">
                  <img
                    v-if="effectivePreviewLogo"
                    :src="effectivePreviewLogo"
                    alt="Preview Logo"
                    class="max-w-full max-h-full object-contain"
                  />
                  <span v-else class="text-xs font-black" :style="{ color: previewPrimary }">POS</span>
                </div>
                <div class="min-w-0">
                  <div class="text-sm font-extrabold tracking-wider uppercase truncate">
                    {{ brandingDraft.nameEn || storeConfig.identity.nameEn }}
                  </div>
                  <div class="text-[11px] font-khmer truncate" :style="{ color: previewAccent }">
                    {{ brandingDraft.nameKm || storeConfig.identity.nameKm }}
                  </div>
                </div>
              </div>

              <!-- Simulated Invoice & UI Elements -->
              <div class="p-4 space-y-3 bg-white dark:bg-[#1C181C]">
                <div class="space-y-1">
                  <p class="text-[11px] text-stone-600 dark:text-stone-300 font-khmer leading-relaxed">
                    {{ brandingDraft.addressKm || storeConfig.contact.addressKm }}
                  </p>
                  <p class="text-[11px] font-mono text-stone-500">
                    Tel: {{ brandingDraft.phone || storeConfig.contact.phone }}
                  </p>
                </div>

                <div class="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-2">
                  <span
                    class="px-2.5 py-1 rounded-full text-[10px] font-bold border"
                    :style="{
                      color: previewAccent,
                      borderColor: previewAccent,
                      backgroundColor: `${previewAccent}1F`
                    }"
                  >
                    Accent Badge
                  </span>
                  <span
                    class="px-4 py-1.5 rounded-xl text-xs font-bold text-white shadow-xs"
                    :style="{ backgroundColor: previewPrimary }"
                  >
                    Primary Action
                  </span>
                </div>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div class="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/70 dark:border-stone-800 flex items-center gap-2">
                <span class="w-3.5 h-3.5 rounded-full shrink-0" :style="{ backgroundColor: previewPrimary }"></span>
                <span class="truncate text-stone-600 dark:text-stone-300">{{ previewPrimary }}</span>
              </div>
              <div class="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/70 dark:border-stone-800 flex items-center gap-2">
                <span class="w-3.5 h-3.5 rounded-full shrink-0" :style="{ backgroundColor: previewAccent }"></span>
                <span class="truncate text-stone-600 dark:text-stone-300">{{ previewAccent }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useHead } from '#imports'
import { storeConfig } from '~/config/store.config'
import {
  DEFAULT_PLATFORM_FEATURES,
  usePlatformConfig,
  type FeatureKey,
  type PlatformFeatures
} from '~/composables/usePlatformConfig'

useHead({
  title: 'Platform Control Panel — Atelier POS'
})

const {
  plan,
  features,
  branding,
  isPlatformOwner,
  loadPlatformConfig,
  saveFeatures,
  saveBranding
} = usePlatformConfig()

const { showAlert } = useUiAlert()

const activeTab = ref<'modules' | 'branding'>('modules')
const savingFeatures = ref(false)
const savingBranding = ref(false)
const logoError = ref('')
const statusBanner = ref<{ type: 'success' | 'error'; message: string } | null>(null)

const moduleDefinitions: { key: FeatureKey; title: string; description: string }[] = [
  {
    key: 'reports',
    title: 'Reports & CSV Exports',
    description: 'Generate and download sales, inventory, and stock adjustment CSV reports.'
  },
  {
    key: 'adjustments',
    title: 'Stock Adjustments',
    description: 'Record manual stock additions, damage/loss write-offs, and audit reversals.'
  },
  {
    key: 'returns_exchanges',
    title: 'Returns & Exchanges',
    description: 'Enable invoice item exchanges and sales return workflows from the sales ledger.'
  },
  {
    key: 'tailoring',
    title: 'Custom Tailoring Orders',
    description: 'Allow custom tailoring order mode, pickup deadlines, and measurement notes in POS.'
  },
  {
    key: 'a5_invoice',
    title: 'A5 Formal Invoices',
    description: 'Enable ISO A5 bilingual invoice previews and printing alongside 80mm thermal slips.'
  },
  {
    key: 'users_roles',
    title: 'Users & Role Groups',
    description: 'Manage staff accounts, cashiers, auditors, and custom permission groups.'
  },
  {
    key: 'activity_logs',
    title: 'Activity & Audit Logs',
    description: 'Track staff login sessions, sales actions, edits, and deletions in an audit trail.'
  },
  {
    key: 'multi_language',
    title: 'Multi-Language Switcher',
    description: 'Display the EN / KM / ZH language switcher in the top navigation bar.'
  },
  {
    key: 'pos_register',
    title: 'Daily Register Open & Close',
    description: 'Require opening a daily dual-currency cash drawer before POS sales, with blind close reconciliation and shift history.'
  },
  {
    key: 'quotations',
    title: 'Quotations & Sample Invoices',
    description: 'Create formal A5 price quotations without deducting stock and convert approved quotes into POS sales in one click.'
  },
  {
    key: 'universal_history',
    title: 'Universal History',
    description: 'Unified searchable timeline combining sales, returns, quotations, register shifts, adjustments, settings, and logins with CSV export.'
  }
]

const planPresets: { id: string; name: string; description: string; features: PlatformFeatures }[] = [
  {
    id: 'starter',
    name: 'Starter',
    description: 'Core POS, Inventory, Categories, Units, Colors, and 80mm thermal slips only.',
    features: {
      reports: false,
      adjustments: false,
      returns_exchanges: false,
      tailoring: false,
      a5_invoice: false,
      users_roles: false,
      activity_logs: false,
      multi_language: false,
      pos_register: false,
      quotations: false,
      universal_history: false
    }
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'Core suite plus Reports, Stock Adjustments, Returns/Exchanges, A5 Invoices, Daily Register, Quotations, and Universal History.',
    features: {
      reports: true,
      adjustments: true,
      returns_exchanges: true,
      tailoring: false,
      a5_invoice: true,
      users_roles: false,
      activity_logs: false,
      multi_language: false,
      pos_register: true,
      quotations: true,
      universal_history: true
    }
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'Full suite with all 11 modules enabled including Tailoring, Daily Register, Quotations, Universal History, Staff Roles, Logs, and i18n.',
    features: {
      reports: true,
      adjustments: true,
      returns_exchanges: true,
      tailoring: true,
      a5_invoice: true,
      users_roles: true,
      activity_logs: true,
      multi_language: true,
      pos_register: true,
      quotations: true,
      universal_history: true
    }
  }
]

const colorPresets = [
  { name: 'Ruby Burgundy', primary: '#8B263E', accent: '#C5A059' },
  { name: 'Royal Navy', primary: '#1E3A5F', accent: '#D4AF37' },
  { name: 'Emerald Jade', primary: '#14532D', accent: '#D4A359' },
  { name: 'Obsidian Charcoal', primary: '#27272A', accent: '#D4A373' },
  { name: 'Warm Terracotta', primary: '#9A3412', accent: '#E0A458' }
]

const selectedPlan = ref<string>(plan.value || 'enterprise')
const featureDraft = reactive<PlatformFeatures>({ ...DEFAULT_PLATFORM_FEATURES, ...features.value })

const brandingDraft = reactive({
  nameEn: branding.value?.nameEn || storeConfig.identity.nameEn,
  nameKm: branding.value?.nameKm || storeConfig.identity.nameKm,
  phone: branding.value?.phone || storeConfig.contact.phone,
  addressKm: branding.value?.addressKm || storeConfig.contact.addressKm,
  logo: branding.value?.logo || storeConfig.identity.logo,
  primaryColor: branding.value?.primaryColor || storeConfig.theme.primary,
  accentColor: branding.value?.accentColor || storeConfig.theme.accent
})

const syncDraftsFromState = () => {
  selectedPlan.value = plan.value || 'enterprise'
  Object.assign(featureDraft, DEFAULT_PLATFORM_FEATURES, features.value)
  brandingDraft.nameEn = branding.value?.nameEn || storeConfig.identity.nameEn
  brandingDraft.nameKm = branding.value?.nameKm || storeConfig.identity.nameKm
  brandingDraft.phone = branding.value?.phone || storeConfig.contact.phone
  brandingDraft.addressKm = branding.value?.addressKm || storeConfig.contact.addressKm
  brandingDraft.logo = branding.value?.logo || storeConfig.identity.logo
  brandingDraft.primaryColor = branding.value?.primaryColor || storeConfig.theme.primary
  brandingDraft.accentColor = branding.value?.accentColor || storeConfig.theme.accent
}

onMounted(async () => {
  await loadPlatformConfig(true)
  syncDraftsFromState()
})

watch([plan, features, branding], () => {
  if (!savingFeatures.value && !savingBranding.value) {
    syncDraftsFromState()
  }
})

const planLabel = computed(() => {
  const current = (plan.value || 'enterprise').toLowerCase()
  if (current === 'starter') return 'Starter Plan'
  if (current === 'pro') return 'Pro Plan'
  if (current === 'enterprise') return 'Enterprise Plan'
  return `${current.toUpperCase()} Plan`
})

const enabledModuleCount = computed(
  () => moduleDefinitions.filter(m => featureDraft[m.key]).length
)

const applyPlanPreset = (presetId: string) => {
  const preset = planPresets.find(p => p.id === presetId)
  if (!preset) return
  selectedPlan.value = preset.id
  Object.assign(featureDraft, preset.features)
}

const toggleModule = (key: FeatureKey) => {
  featureDraft[key] = !featureDraft[key]
  const matching = planPresets.find(p =>
    moduleDefinitions.every(m => p.features[m.key] === featureDraft[m.key])
  )
  selectedPlan.value = matching ? matching.id : 'custom'
}

const resetFeatureDraft = () => {
  selectedPlan.value = plan.value || 'enterprise'
  Object.assign(featureDraft, DEFAULT_PLATFORM_FEATURES, features.value)
  statusBanner.value = null
}

const handleSaveFeatures = async () => {
  if (savingFeatures.value) return
  savingFeatures.value = true
  statusBanner.value = null
  try {
    await saveFeatures({
      plan: selectedPlan.value,
      features: { ...featureDraft }
    })
    statusBanner.value = { type: 'success', message: 'Module licensing settings saved and applied live.' }
    await showAlert('Module licensing settings updated successfully.', 'Saved', 'success')
  } catch (err: any) {
    const msg = err?.message || 'Could not save module settings.'
    statusBanner.value = { type: 'error', message: msg }
    await showAlert(msg, 'Save Failed', 'error')
  } finally {
    savingFeatures.value = false
  }
}

const isValidHex = (val: string) => /^#[0-9A-Fa-f]{6}$/.test((val || '').trim())

const previewPrimary = computed(() =>
  isValidHex(brandingDraft.primaryColor) ? brandingDraft.primaryColor.trim() : storeConfig.theme.primary
)
const previewAccent = computed(() =>
  isValidHex(brandingDraft.accentColor) ? brandingDraft.accentColor.trim() : storeConfig.theme.accent
)
const effectivePreviewLogo = computed(() => brandingDraft.logo || storeConfig.identity.logo)

const applyColorPreset = (palette: { primary: string; accent: string }) => {
  brandingDraft.primaryColor = palette.primary
  brandingDraft.accentColor = palette.accent
}

const isActivePalette = (palette: { primary: string; accent: string }) =>
  brandingDraft.primaryColor.toLowerCase() === palette.primary.toLowerCase() &&
  brandingDraft.accentColor.toLowerCase() === palette.accent.toLowerCase()

const handleLogoUpload = (event: Event) => {
  logoError.value = ''
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  const allowed = ['image/png', 'image/jpeg', 'image/svg+xml']
  if (!allowed.includes(file.type)) {
    logoError.value = 'Please select a PNG, JPG, or SVG image.'
    input.value = ''
    return
  }
  if (file.size > 1024 * 1024) {
    logoError.value = 'Logo file must be 1MB or smaller.'
    input.value = ''
    return
  }

  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      brandingDraft.logo = reader.result
    }
  }
  reader.onerror = () => {
    logoError.value = 'Could not read image file.'
  }
  reader.readAsDataURL(file)
  input.value = ''
}

const resetLogoToDefault = () => {
  logoError.value = ''
  brandingDraft.logo = storeConfig.identity.logo
}

const resetBrandingDraft = () => {
  logoError.value = ''
  statusBanner.value = null
  brandingDraft.nameEn = branding.value?.nameEn || storeConfig.identity.nameEn
  brandingDraft.nameKm = branding.value?.nameKm || storeConfig.identity.nameKm
  brandingDraft.phone = branding.value?.phone || storeConfig.contact.phone
  brandingDraft.addressKm = branding.value?.addressKm || storeConfig.contact.addressKm
  brandingDraft.logo = branding.value?.logo || storeConfig.identity.logo
  brandingDraft.primaryColor = branding.value?.primaryColor || storeConfig.theme.primary
  brandingDraft.accentColor = branding.value?.accentColor || storeConfig.theme.accent
}

const handleSaveBranding = async () => {
  if (savingBranding.value) return
  if (!isValidHex(brandingDraft.primaryColor) || !isValidHex(brandingDraft.accentColor)) {
    const msg = 'Primary and Accent colors must be valid 6-digit hex codes (e.g. #8B263E).'
    statusBanner.value = { type: 'error', message: msg }
    await showAlert(msg, 'Invalid Color', 'warning')
    return
  }

  savingBranding.value = true
  statusBanner.value = null
  try {
    await saveBranding({
      nameEn: brandingDraft.nameEn.trim() || storeConfig.identity.nameEn,
      nameKm: brandingDraft.nameKm.trim() || storeConfig.identity.nameKm,
      phone: brandingDraft.phone.trim() || storeConfig.contact.phone,
      addressKm: brandingDraft.addressKm.trim() || storeConfig.contact.addressKm,
      logo: brandingDraft.logo || storeConfig.identity.logo,
      primaryColor: brandingDraft.primaryColor.trim().toUpperCase(),
      accentColor: brandingDraft.accentColor.trim().toUpperCase()
    })
    statusBanner.value = { type: 'success', message: 'Store branding & theme saved and applied across the app.' }
    await showAlert('Store branding and theme updated live.', 'Branding Saved', 'success')
  } catch (err: any) {
    const msg = err?.message || 'Could not save store branding.'
    statusBanner.value = { type: 'error', message: msg }
    await showAlert(msg, 'Save Failed', 'error')
  } finally {
    savingBranding.value = false
  }
}
</script>
