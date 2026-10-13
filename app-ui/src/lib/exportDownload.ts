import { API_BASE_URL } from './apiBase'

const EXPORT_BASE_URL = `${API_BASE_URL}/export`

export interface ExportParams {
  search?: string
  sortBy?: string
  sortDir?: 'ASC' | 'DESC'
  fyYear?: string
  dateFrom?: string
  dateTo?: string
  siteName?: string
  partyName?: string
  category?: string
}

/** Downloads every row matching the current search/sort/filters (never the current
 * page/pageSize — export always means "the full filtered dataset"), generated
 * server-side. Reuses the same Bearer token apolloClient.ts reads from localStorage. */
export async function downloadExport(
  endpoint: string,
  params: ExportParams,
  format: 'xlsx' | 'csv' = 'xlsx',
  layout: 'flat' | 'by-fy' = 'flat',
) {
  const token = localStorage.getItem('auth_token')
  const query = new URLSearchParams()
  query.set('format', format)
  if (layout === 'by-fy') query.set('layout', 'by-fy')
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value))
  }

  const res = await fetch(`${EXPORT_BASE_URL}${endpoint}?${query.toString()}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new Error(`Export failed: ${res.status}`)

  const blob = await res.blob()
  const disposition = res.headers.get('Content-Disposition') ?? ''
  const match = disposition.match(/filename="([^"]+)"/)
  const fileName = match ? match[1] : `export.${format}`

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}
