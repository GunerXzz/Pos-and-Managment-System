<template>
  <NuxtLoadingIndicator :height="3" :color="loadingIndicatorColor" :throttle="0" />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { usePlatformConfig } from '~/composables/usePlatformConfig'
import { useStoreBranding } from '~/composables/useStoreBranding'
import { useProductImages } from '~/composables/useProductImages'

const { loadPlatformConfig } = usePlatformConfig()
const { loadAvailableProductImages } = useProductImages()
const { theme } = useStoreBranding()

const loadingIndicatorColor = computed(
  () => `linear-gradient(to right, ${theme.value.primary}, ${theme.value.accent})`
)

onMounted(() => {
  void loadPlatformConfig()
  void loadAvailableProductImages()
})
</script>
