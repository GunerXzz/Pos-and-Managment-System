import { computed, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useColorMode } from '#imports'
import { storeConfig, type MasterStoreConfig, type StoreThemeConfig } from '~/config/store.config'
import { usePlatformConfig } from '~/composables/usePlatformConfig'

const pickNonEmpty = (override: string | null | undefined, fallback: string): string => {
  if (typeof override === 'string' && override.trim().length > 0) {
    return override.trim()
  }
  return fallback
}

export function useStoreBranding() {
  const i18n = useI18n()
  const colorMode = useColorMode()
  const { branding: platformBranding } = usePlatformConfig()

  const storeNameEn = computed(() => pickNonEmpty(platformBranding.value?.nameEn, storeConfig.identity.nameEn))
  const storeNameKm = computed(() => pickNonEmpty(platformBranding.value?.nameKm, storeConfig.identity.nameKm))

  // Localized store name based on active app language
  const storeName = computed(() => {
    const locale = i18n?.locale?.value || storeConfig.localization.defaultLocale
    if (locale === 'km') {
      return storeNameKm.value || storeNameEn.value
    }
    if (locale === 'zh' && storeConfig.identity.nameZh) {
      return storeConfig.identity.nameZh
    }
    return storeNameEn.value
  })

  // Localized address based on active language
  const storeAddress = computed(() => {
    const liveAddressKm = pickNonEmpty(platformBranding.value?.addressKm, storeConfig.contact.addressKm)
    const locale = i18n?.locale?.value || storeConfig.localization.defaultLocale
    if (locale === 'en' && storeConfig.contact.addressEn && !platformBranding.value?.addressKm) {
      return storeConfig.contact.addressEn
    }
    return liveAddressKm
  })

  const storePhone = computed(() => pickNonEmpty(platformBranding.value?.phone, storeConfig.contact.phone))
  const storeLogo = computed(() => {
    const override = platformBranding.value?.logo
    if (typeof override === 'string' && override.trim().length > 0) {
      return override.trim()
    }
    return storeConfig.identity.logo
  })

  const invoiceLogo = computed(() => {
    const override = platformBranding.value?.logo
    if (typeof override === 'string' && override.trim().length > 0 && override.trim() !== storeConfig.identity.logo) {
      return override.trim()
    }
    return storeConfig.identity.invoiceLogo || storeConfig.identity.logo
  })

  const theme = computed<StoreThemeConfig>(() => {
    const primary = pickNonEmpty(platformBranding.value?.primaryColor, storeConfig.theme.primary)
    const accent = pickNonEmpty(platformBranding.value?.accentColor, storeConfig.theme.accent)
    return {
      ...storeConfig.theme,
      primary,
      accent,
      focusRing: accent
    }
  })

  const isDarkMode = computed(() => colorMode.value === 'dark')

  // Apply CSS custom properties to document root for dynamic theme propagation
  const applyThemeTokens = () => {
    if (!import.meta.client) return
    const root = document.documentElement
    const currentTheme = theme.value
    const isDark = colorMode.value === 'dark'

    root.style.setProperty('--brand-primary', currentTheme.primary)
    root.style.setProperty('--brand-accent', currentTheme.accent)
    root.style.setProperty('--brand-primary-foreground', currentTheme.primaryForeground)
    root.style.setProperty('--focus-ring', currentTheme.focusRing)

    if (isDark) {
      root.style.setProperty('--app-background', currentTheme.darkBackground)
      root.style.setProperty('--app-surface', currentTheme.darkSurface)
      root.style.setProperty('--text-primary', currentTheme.darkTextPrimary)
      root.style.setProperty('--text-secondary', currentTheme.darkTextSecondary)
      root.style.setProperty('--border-default', currentTheme.darkBorderDefault)
    } else {
      root.style.setProperty('--app-background', currentTheme.background)
      root.style.setProperty('--app-surface', currentTheme.surface)
      root.style.setProperty('--text-primary', currentTheme.textPrimary)
      root.style.setProperty('--text-secondary', currentTheme.textSecondary)
      root.style.setProperty('--border-default', currentTheme.borderDefault)
    }
  }

  // Automatically sync theme tokens on client mount and color mode / branding changes
  if (import.meta.client) {
    watchEffect(() => {
      applyThemeTokens()
    })
  }

  return {
    storeConfig: storeConfig as MasterStoreConfig,
    storeName,
    storeNameEn,
    storeNameKm,
    storeAddress,
    storePhone,
    storeLogo,
    invoiceLogo,
    theme,
    invoiceConfig: computed(() => storeConfig.invoice),
    isDarkMode,
    applyThemeTokens
  }
}
