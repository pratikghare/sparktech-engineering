import type { ColumnDef } from '@tanstack/react-table'

export interface MaterialInwardRecord {
  id: number
  date: string
  partyName: string | null
  description: string
  qty: number | null
  unit: string | null
  rate: number | null
  payment: number | null
  siteName: string | null
}

const inr = (v: number | null) =>
  v == null ? '—' : `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const materialInwardColumns: ColumnDef<MaterialInwardRecord, unknown>[] = [
  {
    accessorKey: 'date',
    header: 'Date',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue())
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
    header: 'Supplier',
    enableSorting: true,
    cell: ({ getValue }) => <span className="font-medium">{String(getValue() ?? '—')}</span>,
  },
  {
    accessorKey: 'description',
    header: 'Material',
    enableSorting: true,
    cell: ({ getValue }) => <span>{String(getValue())}</span>,
  },
  {
    accessorKey: 'qty',
    header: 'Qty',
    enableSorting: true,
    meta: { align: 'right' },
    cell: ({ getValue }) => {
      const v = getValue() as number | null
      return <span>{v != null ? v.toLocaleString('en-IN') : '—'}</span>
    },
  },
  {
    accessorKey: 'unit',
    header: 'Unit',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      return v ? (
        <span className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium">
          {v}
        </span>
      ) : (
        <span className="text-muted-foreground">—</span>
      )
    },
  },
  {
    accessorKey: 'rate',
    header: 'Rate',
    enableSorting: true,
    meta: { align: 'right' },
    cell: ({ getValue }) => (
      <span className="text-muted-foreground">{inr(getValue() as number | null)}</span>
    ),
  },
  {
    accessorKey: 'payment',
    header: 'Amount',
    enableSorting: true,
    meta: { align: 'right' },
    cell: ({ getValue }) => (
      <span className="font-semibold">{inr(getValue() as number | null)}</span>
    ),
  },
  {
    accessorKey: 'siteName',
    header: 'Site',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      return v ? <span>{v}</span> : <span className="text-muted-foreground">—</span>
    },
  },
]
