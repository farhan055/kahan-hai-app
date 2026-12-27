export type Locale = 'en' | 'ur'

export const LOCALE_COOKIE = 'kh_lang'
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export function normalizeLocale(value: string | undefined | null): Locale {
  return value?.trim().toLowerCase().startsWith('ur') ? 'ur' : 'en'
}

export function localeDir(locale: Locale): 'ltr' | 'rtl' {
  return locale === 'ur' ? 'rtl' : 'ltr'
}
