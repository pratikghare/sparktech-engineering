// GraphQL/app-ui dates are DD.MM.YYYY strings; MySQL DATE columns are YYYY-MM-DD.

export function toDbDate(d: string): string {
  const [dd, mm, yyyy] = d.split('.')
  return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`
}

export function fromDbDate(d: Date | string | null): string | null {
  if (!d) return null
  const iso = typeof d === 'string' ? d : d.toISOString().slice(0, 10)
  const [yyyy, mm, dd] = iso.slice(0, 10).split('-')
  return `${dd}.${mm}.${yyyy}`
}
