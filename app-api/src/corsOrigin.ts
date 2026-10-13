// Any port on localhost or a private-range LAN address, so the app is reachable
// from phones/tablets on the same network. Vite also silently falls back to the
// next free port when 5173 is taken, which a fixed list kept breaking.
// LAN-only by design — do not reuse this as-is for a public deployment.
export const DEV_ORIGIN =
  /^http:\/\/(localhost|127\.0\.0\.1|10\.[\d.]+|192\.168\.[\d.]+|172\.(1[6-9]|2\d|3[01])\.[\d.]+)(:\d+)?$/

// Deployed UI origin(s), comma-separated, e.g. CORS_ORIGIN=https://app.example.com
const EXTRA_ORIGINS = (process.env.CORS_ORIGIN ?? '')
  .split(',')
  .map(o => o.trim().replace(/\/$/, ''))
  .filter(Boolean)

export const ALLOWED_ORIGINS: (RegExp | string)[] = [DEV_ORIGIN, ...EXTRA_ORIGINS]
