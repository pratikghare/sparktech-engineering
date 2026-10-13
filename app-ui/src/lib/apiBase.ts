// Hardcoding localhost breaks the app on every device except the one running the
// dev server — a phone on the LAN resolves 'localhost' to itself. Derive the API
// host from whatever host served the page so LAN access works unchanged, and let
// VITE_API_URL override it for deployments where the API isn't on the same host.
export const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? `http://${window.location.hostname}:8877`
