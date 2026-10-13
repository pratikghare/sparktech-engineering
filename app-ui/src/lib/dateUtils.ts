/** Convert DD.MM.YYYY string to HTML date input value (YYYY-MM-DD) */
export function toInputDate(ddmmyyyy: string): string {
  const parts = ddmmyyyy.split('.')
  if (parts.length !== 3) return ''
  return `${parts[2]}-${parts[1]}-${parts[0]}`
}

/** Convert HTML date input value (YYYY-MM-DD) to DD.MM.YYYY string */
export function fromInputDate(yyyymmdd: string): string {
  const parts = yyyymmdd.split('-')
  if (parts.length !== 3) return ''
  return `${parts[2]}.${parts[1]}.${parts[0]}`
}

/** Derive financial year label (e.g. "2024-25") from a DD.MM.YYYY date string */
export function calcFyYear(ddmmyyyy: string): string {
  const parts = ddmmyyyy.split('.')
  if (parts.length !== 3) return ''
  const month = parseInt(parts[1], 10)
  const year = parseInt(parts[2], 10)
  if (isNaN(month) || isNaN(year)) return ''
  const fyStart = month >= 4 ? year : year - 1
  return `${fyStart}-${String(fyStart + 1).slice(-2)}`
}
