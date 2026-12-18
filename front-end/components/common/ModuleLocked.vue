<template>
  <div class="p-6 md:p-12 min-h-[70vh] flex items-center justify-center bg-[#F6F3EE] dark:bg-[#121013]">
    <div class="w-full max-w-md bg-white dark:bg-[#1C181C] rounded-3xl border border-stone-200/80 dark:border-stone-800 shadow-sm p-8 text-center space-y-5">
      <div class="w-16 h-16 mx-auto rounded-2xl bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 flex items-center justify-center text-[#8B263E] dark:text-[#C5A059]">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </div>

      <div class="space-y-1.5">
        <span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#C5A059]/15 text-[#C5A059] border border-[#C5A059]/30">
          Module Disabled
        </span>
        <h1 class="text-lg font-bold text-stone-900 dark:text-stone-100">
          {{ moduleName ? `${moduleName} is Locked` : 'Module Not Enabled' }}
        </h1>
        <p class="text-xs sm:text-sm text-stone-500 dark:text-stone-400 leading-relaxed">
          This module is not enabled on the current plan. Contact your Platform Owner to upgrade or activate this feature.
        </p>
      </div>

      <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        <NuxtLink
          to="/dashboard"
          class="px-5 py-2.5 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-bold shadow-xs hover:opacity-90 transition btn-press"
        >
          Back to Dashboard
        </NuxtLink>
        <NuxtLink
          v-if="isPlatformOwner"
          to="/platform-admin"
          class="px-5 py-2.5 rounded-xl bg-[#8B263E] hover:bg-[#721F32] text-white text-xs font-bold shadow-xs transition btn-press"
        >
          Open Platform Control
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { usePlatformConfig } from '~/composables/usePlatformConfig'

withDefaults(defineProps<{
  moduleName?: string
}>(), {
  moduleName: ''
})

const { isPlatformOwner } = usePlatformConfig()
</script>
