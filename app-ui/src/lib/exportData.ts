import * as XLSX from 'xlsx'
import type { ColumnDef } from '@tanstack/react-table'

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

export function exportToExcel<TData>(data: TData[], columns: ColumnDef<TData, unknown>[], fileName = 'export') {
  const { headers, rows } = toRows(data, columns)
  const sheet = XLSX.utils.aoa_to_sheet([headers, ...rows])
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, 'Data')
  XLSX.writeFile(workbook, `${fileName}.xlsx`)
}

function escapeCsvValue(v: unknown): string {
  const s = String(v ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function exportToCsv<TData>(data: TData[], columns: ColumnDef<TData, unknown>[], fileName = 'export') {
  const { headers, rows } = toRows(data, columns)
  const lines = [headers, ...rows].map(line => line.map(escapeCsvValue).join(','))
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${fileName}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
