<template>
  <img
    v-if="resolvedSrc && !failed"
    :src="resolvedSrc"
    :alt="alt || code || 'Product'"
    loading="lazy"
    decoding="async"
    @error="failed = true"
    :class="imgClass"
  />
  <div
    v-else
    class="w-full h-full flex flex-col items-center justify-center relative select-none overflow-hidden"
    :style="swatchBackdropStyle"
  >
    <div
      :class="circleSizeClass"
      class="rounded-full border-2 border-white/80 dark:border-white/15 shadow-xs flex items-center justify-center shrink-0"
      :style="{ backgroundColor: swatchColor }"
    >
      <svg
        v-if="size === 'lg' || size === 'md'"
        xmlns="http://www.w3.org/2000/svg"
        :class="iconSizeClass"
        class="text-white drop-shadow-2xs"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.8"
          d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
        />
      </svg>
      <span v-else class="text-[9px] font-mono font-bold text-white uppercase tracking-tight">
        {{ shortSku }}
      </span>
    </div>
    <span
      v-if="showLabel && (size === 'lg' || size === 'sm')"
      class="text-[9px] font-mono font-bold text-stone-500 dark:text-stone-400 mt-1 uppercase tracking-wider truncate max-w-[90%]"
    >
      {{ colorName || shortSku }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useProductImages } from '~/composables/useProductImages'

const PALETTE = ['#8B263E', '#C5A059', '#6B4E71', '#2E5A68', '#8C5E3C', '#4D6B53']

const props = withDefaults(defineProps<{
  src?: string | null
  alt?: string
  code?: string
  colorCode?: string | null
  colorName?: string | null
  size?: 'xs' | 'sm' | 'md' | 'lg'
  showLabel?: boolean
  imgClass?: string
}>(), {
  src: '',
  alt: '',
  code: '',
  colorCode: '',
  colorName: '',
  size: 'md',
  showLabel: false,
  imgClass: 'w-full h-full object-cover'
})

const { resolveProductImage } = useProductImages()
const failed = ref(false)

const resolvedSrc = computed(() => resolveProductImage(props.src))

watch(resolvedSrc, () => {
  failed.value = false
})

const shortSku = computed(() => {
  const clean = (props.code || 'PK').replace(/[^A-Za-z0-9]/g, '')
  return clean.slice(0, 3).toUpperCase() || 'PK'
})

const swatchColor = computed(() => {
  if (props.colorCode && /^#[0-9a-fA-F]{3,8}$/.test(props.colorCode)) {
    return props.colorCode
  }
  const seed = props.code || props.alt || 'PK'
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return PALETTE[hash % PALETTE.length]
})

const swatchBackdropStyle = computed(() => ({
  backgroundColor: `${swatchColor.value}18`
}))

const circleSizeClass = computed(() => {
  if (props.size === 'xs') return 'w-6 h-6'
  if (props.size === 'sm') return 'w-7 h-7'
  if (props.size === 'lg') return 'w-16 h-16'
  return 'w-11 h-11'
})

const iconSizeClass = computed(() => {
  return props.size === 'lg' ? 'h-7 w-7' : 'h-5 w-5'
})
</script>
