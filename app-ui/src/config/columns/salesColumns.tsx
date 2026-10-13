import type { ColumnDef } from '@tanstack/react-table'

export interface SalesRecord {
  id: number
  billNo: string
  date: string
  partyName: string
  gstin: string
  hsnSac: string
  taxableAmount: number | null
  cgst: number | null
  sgst: number | null
  igst: number | null
  totalAmount: number | null
  gstRate: number | null
  fyYear: string
  // Array slot kept for future multi-rate support
  gstBreakdown?: { rate: number; type: 'CGST+SGST' | 'IGST'; taxable: number; tax: number }[]
}

const inr = (v: number | null) =>
  v == null ? '—' : `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const salesColumns: ColumnDef<SalesRecord, unknown>[] = [
  {
    accessorKey: 'billNo',
    header: 'Bill No.',
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="font-mono text-xs font-medium">{String(getValue())}</span>
    ),
  },
  {
    accessorKey: 'date',
    header: 'Date',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      const p = v.split('.')
      if (p.length !== 3) return <span className="text-muted-foreground text-xs">{v}</span>
      const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
      const month = months[parseInt(p[1], 10) - 1] ?? p[1]
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-xs whitespace-nowrap">
          <span className="font-bold tabular-nums">{p[0]}</span>
          <span className="text-muted-foreground">·</span>
          <span>{month}</span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">'{p[2].slice(-2)}</span>
        </span>
      )
    },
  },
  {
    accessorKey: 'partyName',
    header: 'Party Name',
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="font-medium">{String(getValue())}</span>
    ),
  },
  {
    accessorKey: 'gstin',
    header: 'GSTIN',
    enableSorting: false,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      return v ? (
        <span className="font-mono text-xs text-muted-foreground">{v}</span>
      ) : (
        <span className="text-muted-foreground">—</span>
      )
    },
  },
  {
    accessorKey: 'hsnSac',
    header: 'HSN/SAC',
    enableSorting: false,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      return v ? <span className="font-mono text-xs">{v}</span> : <span className="text-muted-foreground">—</span>
    },
  },
  {
    id: 'gstRate',
    header: 'GST',
    accessorFn: (row) => row.gstRate,
    enableSorting: true,
    cell: ({ row }) => {
      const { gstRate, igst } = row.original
      if (!gstRate) return <span className="text-muted-foreground">—</span>
      const isIgst = (igst ?? 0) > 0
      return (
        <span className="inline-flex items-center rounded-md bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20 dark:bg-blue-900/20 dark:text-blue-400 dark:ring-blue-500/30 whitespace-nowrap">
          {isIgst ? 'IGST' : 'GST'} {gstRate}%
        </span>
      )
    },
  },
  {
    id: 'totalAmount',
    header: 'Amount',
    accessorFn: (row) => row.totalAmount,
    enableSorting: true,
    meta: { align: 'right' },
    cell: ({ row }) => {
      const { taxableAmount, cgst, sgst, igst, totalAmount, gstRate } = row.original
      const isIgst = (igst ?? 0) > 0
      const halfRate = (gstRate ?? 0) / 2
      return (
        <div className="flex flex-col gap-0.5 text-xs">
          <span className="text-muted-foreground">Taxable {inr(taxableAmount)}</span>
          {isIgst ? (
            <span className="text-muted-foreground">IGST ({gstRate}%) {inr(igst)}</span>
          ) : (
            <>
              <span className="text-muted-foreground">CGST ({halfRate}%) {inr(cgst)}</span>
              <span className="text-muted-foreground">SGST ({halfRate}%) {inr(sgst)}</span>
            </>
          )}
          <span className="font-semibold text-foreground text-sm">{inr(totalAmount)}</span>
        </div>
      )
    },
  },
  {
    accessorKey: 'fyYear',
    header: 'FY',
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground whitespace-nowrap">
        {String(getValue())}
      </span>
    ),
  },
]
