import { computed } from 'vue'

let inflightFetch: Promise<void> | null = null

export const useProductImages = () => {
  const config = useRuntimeConfig()
  const apiBase = (config.public.apiBase as string) || 'http://localhost:4000/api/v1'

  const availableFiles = useState<string[]>('pos_available_product_images', () => [])
  const loaded = useState<boolean>('pos_available_product_images_loaded', () => false)

  const availableSet = computed(() => new Set(availableFiles.value))

  const loadAvailableProductImages = async (force = false) => {
    if (!import.meta.client) return
    if (loaded.value && !force) return
    if (inflightFetch && !force) return inflightFetch

    inflightFetch = (async () => {
      try {
        const res = await fetch(`${apiBase}/uploads/products`, {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store'
        })
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data?.files)) {
            availableFiles.value = data.files
          }
        }
      } catch {
        // Fallback gracefully to silk swatch placeholders when offline
      } finally {
        loaded.value = true
        inflightFetch = null
      }
    })()

    return inflightFetch
  }

  const resolveProductImage = (raw?: string | null): string | null => {
    const src = (raw || '').trim()
    if (!src || src === 'no_image.png') return null

    if (
      src.startsWith('data:image/') ||
      src.startsWith('http://') ||
      src.startsWith('https://') ||
      src.startsWith('/')
    ) {
      return src
    }

    // Bare legacy BPAS filename (e.g. "16a56d07f0d7b15fe1434b54b14125f8.jpg")
    // Only request from backend if the file actually exists in back-end/uploads/products/
    if (availableSet.value.has(src)) {
      return `${apiBase}/uploads/products/${encodeURIComponent(src)}`
    }

    return null
  }

  return {
    availableFiles,
    loaded,
    loadAvailableProductImages,
    resolveProductImage
  }
}
