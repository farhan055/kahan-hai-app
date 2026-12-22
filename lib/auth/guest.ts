export const GUEST_COOKIE = 'kh_guest'
const GUEST_STORAGE_KEY = 'kh_guest_mode'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30

function setCookie(value: string, maxAge: number) {
  document.cookie = `${GUEST_COOKIE}=${value}; path=/; max-age=${maxAge}; samesite=lax`
}

export function markGuestMode() {
  setCookie('1', MAX_AGE_SECONDS)
  try {
    window.localStorage.setItem(GUEST_STORAGE_KEY, '1')
  } catch {
    // Storage can be unavailable in private browsing; the cookie is enough.
  }
}

export function clearGuestMode() {
  setCookie('', 0)
  try {
    window.localStorage.removeItem(GUEST_STORAGE_KEY)
  } catch {
    // Ignore.
  }
}
