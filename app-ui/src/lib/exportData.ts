import ExcelJS from 'exceljs'
import type { ColumnDef } from '@tanstack/react-table'

// ── Shared styling ──────────────────────────────────────────────────────

const HEADER_FILL = '1E3A5F' // dark navy
const HEADER_FONT = 'FFFFFF'
const BAND_FILL = 'F1F5F9' // light slate
const BORDER_COLOR = 'D9D9D9'

const thinBorder: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: `FF${BORDER_COLOR}` } },
  left: { style: 'thin', color: { argb: `FF${BORDER_COLOR}` } },
  bottom: { style: 'thin', color: { argb: `FF${BORDER_COLOR}` } },
  right: { style: 'thin', color: { argb: `FF${BORDER_COLOR}` } },
}

function styleHeaderCell(cell: ExcelJS.Cell) {
  cell.font = { bold: true, color: { argb: `FF${HEADER_FONT}` } }
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${HEADER_FILL}` } }
  cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
  cell.border = thinBorder
}

function styleDataCell(cell: ExcelJS.Cell, rowIndex: number, isNumeric: boolean) {
  cell.border = thinBorder
  cell.alignment = { horizontal: isNumeric ? 'right' : 'left', vertical: 'middle' }
  if (rowIndex % 2 === 1) {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${BAND_FILL}` } }
  }
}

async function downloadWorkbook(workbook: ExcelJS.Workbook, fileName: string) {
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${fileName}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}

function autoWidth(header: string, values: unknown[]): number {
  const longest = values.reduce<number>((max, v) => Math.max(max, String(v ?? '').length), header.length)
  return Math.min(Math.max(longest + 2, 10), 40)
}

// ── Generic flat export (every entity except Sales/Purchases) ─────────

function exportableColumns<TData>(columns: ColumnDef<TData, unknown>[]) {
  return columns.filter(col => col.id !== '__select__' && col.id !== '__actions__')
}

function columnLabel<TData>(col: ColumnDef<TData, unknown>): string {
  if (typeof col.header === 'string') return col.header
  const accessorKey = (col as { accessorKey?: string }).accessorKey
  return accessorKey ?? col.id ?? ''
}

function columnValue<TData>(col: ColumnDef<TData, unknown>, row: TData): unknown {
  const accessorFn = (col as { accessorFn?: (row: TData, index: number) => unknown }).accessorFn
  if (typeof accessorFn === 'function') return accessorFn(row, 0)
  const accessorKey = (col as { accessorKey?: string }).accessorKey
  if (accessorKey) return (row as Record<string, unknown>)[accessorKey]
  return undefined
}

function toRows<TData>(data: TData[], columns: ColumnDef<TData, unknown>[]) {
  const cols = exportableColumns(columns)
  const headers = cols.map(columnLabel)
  const rows = data.map(row => cols.map(col => columnValue(col, row) ?? ''))
  return { headers, rows }
}

export async function exportToExcel<TData>(data: TData[], columns: ColumnDef<TData, unknown>[], fileName = 'export') {
  const { headers, rows } = toRows(data, columns)

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Data', { views: [{ state: 'frozen', ySplit: 1 }] })

  sheet.columns = headers.map((h, i) => ({ header: h, width: autoWidth(h, rows.map(r => r[i])) }))
  sheet.getRow(1).eachCell(cell => styleHeaderCell(cell))
  sheet.getRow(1).height = 20

  rows.forEach((row, i) => {
    const excelRow = sheet.addRow(row)
    excelRow.eachCell((cell, colNumber) => {
      const isNumeric = typeof row[colNumber - 1] === 'number'
      styleDataCell(cell, i, isNumeric)
      if (isNumeric) {
        cell.numFmt = Number.isInteger(row[colNumber - 1]) ? '#,##0' : '#,##0.00'
      }
    })
  })

  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } }

  await downloadWorkbook(workbook, fileName)
}

function escapeCsvValue(v: unknown): string {
  const s = String(v ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function downloadCsv(headers: string[], rows: unknown[][], fileName: string) {
  const lines = [headers, ...rows].map(line => line.map(escapeCsvValue).join(','))
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${fileName}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export function exportToCsv<TData>(data: TData[], columns: ColumnDef<TData, unknown>[], fileName = 'export') {
  const { headers, rows } = toRows(data, columns)
  downloadCsv(headers, rows, fileName)
}

// ── Sales / Purchases: GST-rate-bucketed layout ────────────────────────
// Mirrors the "bill wise Sales/Purchases register" layout accountants use —
// one Taxable/CGST/SGST column trio per GST slab (plus IGST), so every bill
// lands in the column group matching its actual rate instead of one flat
// "GST %" + "Amount" pair.

export interface BilledExportRecord {
  billNo: string
  date: string
  partyName: string
  gstin: string | null
  hsnSac: string | null
  taxableAmount: number | null
  cgst: number | null
  sgst: number | null
  igst: number | null
  totalAmount: number | null
  gstRate: number | null
  fyYear: string
}

const GST_SLABS = [5, 12, 18, 28] as const

function bucketRow(r: BilledExportRecord) {
  const isIgst = (r.igst ?? 0) > 0
  const buckets = GST_SLABS.map(slab => {
    const active = !isIgst && r.gstRate === slab
    return {
      taxable: active ? r.taxableAmount ?? 0 : 0,
      cgst: active ? r.cgst ?? 0 : 0,
      sgst: active ? r.sgst ?? 0 : 0,
    }
  })
  const igstBucket = {
    taxable: isIgst ? r.taxableAmount ?? 0 : 0,
    igst: isIgst ? r.igst ?? 0 : 0,
  }
  return { buckets, igstBucket }
}

function billedHeaderRows() {
  const row1: string[] = ['Sr. No', 'Bill No', 'Date', 'Party Name', 'GSTIN', 'HSN/SAC']
  const row2: string[] = ['', '', '', '', '', '']
  for (const slab of GST_SLABS) {
    row1.push(`GST ${slab}%`, '', '')
    row2.push('Taxable Amt', `CGST ${slab / 2}%`, `SGST ${slab / 2}%`)
  }
  row1.push('IGST 18%', '')
  row2.push('Taxable Amt', 'IGST 18%')
  row1.push('Total Amount', 'FY Year')
  row2.push('', '')
  return [row1, row2]
}

function billedDataRows(data: BilledExportRecord[]) {
  return data.map((r, i) => {
    const { buckets, igstBucket } = bucketRow(r)
    const row: unknown[] = [i + 1, r.billNo, r.date, r.partyName, r.gstin ?? '', r.hsnSac ?? '']
    for (const b of buckets) row.push(b.taxable, b.cgst, b.sgst)
    row.push(igstBucket.taxable, igstBucket.igst)
    row.push(r.totalAmount ?? 0, r.fyYear)
    return row
  })
}

const BILLED_NUMERIC_COLS = new Set([0, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20])

export async function exportBilledToExcel(data: BilledExportRecord[], fileName = 'export') {
  const [row1, row2] = billedHeaderRows()
  const rows = billedDataRows(data)
  const colCount = row1.length

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Data', { views: [{ state: 'frozen', ySplit: 2 }] })

  sheet.addRow(row1)
  sheet.addRow(row2)

  // Merge the group header row across its sub-columns, and vertically merge
  // the columns that have no sub-header (Sr. No .. HSN/SAC, Total Amount, FY Year).
  const verticalCols = [1, 2, 3, 4, 5, 6]
  for (const c of verticalCols) sheet.mergeCells(1, c, 2, c)
  let col = 7
  for (const _slab of GST_SLABS) { sheet.mergeCells(1, col, 1, col + 2); col += 3 }
  sheet.mergeCells(1, col, 1, col + 1) // IGST 18%
  col += 2
  sheet.mergeCells(1, col, 2, col)     // Total Amount
  sheet.mergeCells(1, col + 1, 2, col + 1) // FY Year

  for (let r = 1; r <= 2; r++) {
    sheet.getRow(r).eachCell({ includeEmpty: true }, cell => styleHeaderCell(cell))
    sheet.getRow(r).height = 20
  }

  const widths = row2.map((h, i) => autoWidth(h || row1[i], rows.map(r => r[i])))
  sheet.columns = widths.map(w => ({ width: w }))

  rows.forEach((row, i) => {
    const excelRow = sheet.addRow(row)
    excelRow.eachCell((cell, colNumber) => {
      const isNumeric = BILLED_NUMERIC_COLS.has(colNumber - 1)
      styleDataCell(cell, i, isNumeric)
      if (isNumeric) {
        const v = row[colNumber - 1]
        cell.numFmt = typeof v === 'number' && !Number.isInteger(v) ? '#,##0.00' : '#,##0'
      }
    })
  })

  sheet.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: colCount } }

  await downloadWorkbook(workbook, fileName)
}

export function exportBilledToCsv(data: BilledExportRecord[], fileName = 'export') {
  const [row1, row2] = billedHeaderRows()
  // CSV can't merge cells — forward-fill the group label (Excel implies it via
  // merged cells) so every sub-column reads e.g. "GST 5% - CGST 2.5%".
  let lastGroup = ''
  const headers = row1.map((h, i) => {
    if (h) lastGroup = h
    return row2[i] ? `${lastGroup} - ${row2[i]}` : h
  })
  const rows = billedDataRows(data)
  downloadCsv(headers, rows, fileName)
}

// ── Sales / Purchases: grouped by Financial Year ───────────────────────
// Same GST-bucketed columns, but split into one block per FY — a divider
// banner row, that FY's bills (Sr. No numbered continuously across the
// whole export, matching the reference register), then a subtotal row —
// followed by a grand total row after the last FY.

function toTimestamp(ddmmyyyy: string): number {
  const [dd, mm, yyyy] = ddmmyyyy.split('.')
  return new Date(`${yyyy}-${mm}-${dd}`).getTime()
}

function groupByFy(data: BilledExportRecord[]): [string, BilledExportRecord[]][] {
  const sorted = [...data].sort((a, b) =>
    a.fyYear !== b.fyYear ? a.fyYear.localeCompare(b.fyYear) : toTimestamp(a.date) - toTimestamp(b.date)
  )
  const groups = new Map<string, BilledExportRecord[]>()
  for (const r of sorted) {
    if (!groups.has(r.fyYear)) groups.set(r.fyYear, [])
    groups.get(r.fyYear)!.push(r)
  }
  return [...groups.entries()]
}

function sumBilled(records: BilledExportRecord[]) {
  const bucketSums = GST_SLABS.map(() => ({ taxable: 0, cgst: 0, sgst: 0 }))
  let igstTaxable = 0
  let igstAmt = 0
  let total = 0
  for (const r of records) {
    const { buckets, igstBucket } = bucketRow(r)
    buckets.forEach((b, i) => {
      bucketSums[i].taxable += b.taxable
      bucketSums[i].cgst += b.cgst
      bucketSums[i].sgst += b.sgst
    })
    igstTaxable += igstBucket.taxable
    igstAmt += igstBucket.igst
    total += r.totalAmount ?? 0
  }
  return { bucketSums, igstTaxable, igstAmt, total }
}

function totalsRow(label: string, records: BilledExportRecord[]): unknown[] {
  const { bucketSums, igstTaxable, igstAmt, total } = sumBilled(records)
  const row: unknown[] = [label, '', '', '', '', '']
  for (const b of bucketSums) row.push(b.taxable, b.cgst, b.sgst)
  row.push(igstTaxable, igstAmt, total, '')
  return row
}

const SUBTOTAL_FILL = 'FFFDE9C8' // light amber

function styleTotalsRow(row: ExcelJS.Row, fill: string, fontColor: string, mergeThroughCol: number) {
  row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    cell.font = { bold: true, color: { argb: fontColor } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } }
    cell.border = thinBorder
    const isNumeric = BILLED_NUMERIC_COLS.has(colNumber - 1)
    cell.alignment = { horizontal: colNumber === 1 ? 'center' : isNumeric ? 'right' : 'left', vertical: 'middle' }
    if (isNumeric) cell.numFmt = '#,##0.00'
  })
  row.worksheet.mergeCells(row.number, 1, row.number, mergeThroughCol)
}

/** Excel sheet names: 31 char max, and : \ / ? * [ ] are illegal. */
function safeSheetName(name: string): string {
  return name.replace(/[:\\/?*[\]]/g, '-').slice(0, 31)
}

function addBilledHeader(sheet: ExcelJS.Worksheet) {
  const [row1, row2] = billedHeaderRows()
  sheet.addRow(row1)
  sheet.addRow(row2)
  const verticalCols = [1, 2, 3, 4, 5, 6]
  for (const c of verticalCols) sheet.mergeCells(1, c, 2, c)
  let col = 7
  for (const _slab of GST_SLABS) { sheet.mergeCells(1, col, 1, col + 2); col += 3 }
  sheet.mergeCells(1, col, 1, col + 1)
  col += 2
  sheet.mergeCells(1, col, 2, col)
  sheet.mergeCells(1, col + 1, 2, col + 1)
  for (let r = 1; r <= 2; r++) {
    sheet.getRow(r).eachCell({ includeEmpty: true }, cell => styleHeaderCell(cell))
    sheet.getRow(r).height = 20
  }
  return { row1, row2 }
}

function addBilledDataRows(sheet: ExcelJS.Worksheet, records: BilledExportRecord[], startSrNo: number) {
  const rows: unknown[][] = []
  let srNo = startSrNo
  records.forEach((r, i) => {
    const { buckets, igstBucket } = bucketRow(r)
    const rowValues: unknown[] = [srNo++, r.billNo, r.date, r.partyName, r.gstin ?? '', r.hsnSac ?? '']
    for (const b of buckets) rowValues.push(b.taxable, b.cgst, b.sgst)
    rowValues.push(igstBucket.taxable, igstBucket.igst, r.totalAmount ?? 0, r.fyYear)
    rows.push(rowValues)

    const excelRow = sheet.addRow(rowValues)
    excelRow.eachCell((cell, colNumber) => {
      const isNumeric = BILLED_NUMERIC_COLS.has(colNumber - 1)
      styleDataCell(cell, i, isNumeric)
      if (isNumeric) {
        const v = rowValues[colNumber - 1]
        cell.numFmt = typeof v === 'number' && !Number.isInteger(v) ? '#,##0.00' : '#,##0'
      }
    })
  })
  return rows
}

/** One worksheet per financial year (each a self-contained bill register with its own
 * subtotal), plus a Summary sheet up front comparing every FY and the grand total. */
export async function exportBilledByFyToExcel(data: BilledExportRecord[], fileName = 'export', entityLabel = 'Records') {
  const groups = groupByFy(data)
  const workbook = new ExcelJS.Workbook()

  // ── Summary sheet ──────────────────────────────────────────────────
  const summarySheet = workbook.addWorksheet('Summary', { views: [{ state: 'frozen', ySplit: 2 }] })
  const summaryRow1 = ['Financial Year']
  const summaryRow2 = ['']
  for (const slab of GST_SLABS) {
    summaryRow1.push(`GST ${slab}%`, '', '')
    summaryRow2.push('Taxable Amt', `CGST ${slab / 2}%`, `SGST ${slab / 2}%`)
  }
  summaryRow1.push('IGST 18%', '', 'Total Amount')
  summaryRow2.push('Taxable Amt', 'IGST 18%', '')
  summarySheet.addRow(summaryRow1)
  summarySheet.addRow(summaryRow2)
  summarySheet.mergeCells(1, 1, 2, 1)
  let sc = 2
  for (const _slab of GST_SLABS) { summarySheet.mergeCells(1, sc, 1, sc + 2); sc += 3 }
  summarySheet.mergeCells(1, sc, 1, sc + 1)
  summarySheet.mergeCells(1, sc + 2, 2, sc + 2)
  for (let r = 1; r <= 2; r++) {
    summarySheet.getRow(r).eachCell({ includeEmpty: true }, cell => styleHeaderCell(cell))
    summarySheet.getRow(r).height = 20
  }
  const summaryNumericCols = new Set(Array.from({ length: summaryRow1.length - 1 }, (_, i) => i + 1))
  groups.forEach(([fy, records], i) => {
    const { bucketSums, igstTaxable, igstAmt, total } = sumBilled(records)
    const row: unknown[] = [fy]
    for (const b of bucketSums) row.push(b.taxable, b.cgst, b.sgst)
    row.push(igstTaxable, igstAmt, total)
    const excelRow = summarySheet.addRow(row)
    excelRow.eachCell((cell, colNumber) => {
      const isNumeric = summaryNumericCols.has(colNumber - 1)
      styleDataCell(cell, i, isNumeric)
      if (isNumeric) cell.numFmt = '#,##0.00'
    })
  })
  const { bucketSums: gTot, igstTaxable: gIgstTax, igstAmt: gIgst, total: gTotal } = sumBilled(data)
  const grandRow: unknown[] = [`TOTAL ${entityLabel.toUpperCase()}`]
  for (const b of gTot) grandRow.push(b.taxable, b.cgst, b.sgst)
  grandRow.push(gIgstTax, gIgst, gTotal)
  styleTotalsRow(summarySheet.addRow(grandRow), `FF${HEADER_FILL}`, 'FFFFFFFF', 1)
  summarySheet.columns = summaryRow1.map((h, i) => ({ width: autoWidth(h || summaryRow2[i], []) }))

  // ── One sheet per FY ─────────────────────────────────────────────────
  for (const [fy, records] of groups) {
    const sheet = workbook.addWorksheet(safeSheetName(`FY ${fy}`), { views: [{ state: 'frozen', ySplit: 2 }] })
    const { row1, row2 } = addBilledHeader(sheet)
    const rows = addBilledDataRows(sheet, records, 1)
    styleTotalsRow(sheet.addRow(totalsRow(`Total — FY ${fy}`, records)), SUBTOTAL_FILL, 'FF000000', 6)
    const widths = row2.map((h, i) => autoWidth(h || row1[i], rows.map(r => r[i])))
    sheet.columns = widths.map(w => ({ width: w }))
    sheet.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: row1.length } }
  }

  await downloadWorkbook(workbook, fileName)
}

export function exportBilledByFyToCsv(data: BilledExportRecord[], fileName = 'export', entityLabel = 'Records') {
  const [row1, row2] = billedHeaderRows()
  let lastGroup = ''
  const headers = row1.map((h, i) => {
    if (h) lastGroup = h
    return row2[i] ? `${lastGroup} - ${row2[i]}` : h
  })

  const groups = groupByFy(data)
  const rows: unknown[][] = []
  let srNo = 1
  for (const [fy, records] of groups) {
    rows.push([`Financial Year ${fy}`, ...Array(headers.length - 1).fill('')])
    for (const r of records) {
      const { buckets, igstBucket } = bucketRow(r)
      const row: unknown[] = [srNo++, r.billNo, r.date, r.partyName, r.gstin ?? '', r.hsnSac ?? '']
      for (const b of buckets) row.push(b.taxable, b.cgst, b.sgst)
      row.push(igstBucket.taxable, igstBucket.igst, r.totalAmount ?? 0, r.fyYear)
      rows.push(row)
    }
    rows.push(totalsRow(`Total - FY ${fy}`, records))
  }
  rows.push(totalsRow(`TOTAL ${entityLabel.toUpperCase()}`, data))

  downloadCsv(headers, rows, fileName)
}
