// Shared between the server reset routes and the browser flow, so these values never import server-only code.
export const RESET_TTL_MINUTES = 30
export const RESET_TTL_SECONDS = RESET_TTL_MINUTES * 60
export const RESET_EMAIL_COOLDOWN_SECONDS = 60
export const RESET_MAX_VERIFY_ATTEMPTS = 5
export const RESET_SESSION_TTL_MINUTES = 10
export const RESET_SESSION_TTL_SECONDS = RESET_SESSION_TTL_MINUTES * 60
