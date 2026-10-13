import type { ColumnDef } from '@tanstack/react-table'

export interface LabourRecord {
  id: number
  date: string
  labour: string
  noOfLabour: number | null
  work: string | null
  ratePerDay: number | null
  payment: number | null
  siteName: string | null
}

const inr = (v: number | null) =>
  v == null ? '—' : `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`

export const labourColumns: ColumnDef<LabourRecord, unknown>[] = [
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
    accessorKey: 'labour',
    header: 'Labour Type',
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium">
        {String(getValue())}
      </span>
    ),
  },
  {
    accessorKey: 'noOfLabour',
    header: 'Count',
    enableSorting: true,
    meta: { align: 'right' },
    cell: ({ getValue }) => {
      const v = getValue() as number | null
      return <span className="font-medium">{v ?? '—'}</span>
    },
  },
  {
    accessorKey: 'work',
    header: 'Work Description',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = getValue() as string | null
      return v ? <span>{v}</span> : <span className="text-muted-foreground">—</span>
    },
  },
  {
    accessorKey: 'ratePerDay',
    header: 'Rate / Day',
    enableSorting: true,
    meta: { align: 'right' },
    cell: ({ getValue }) => (
      <span className="text-muted-foreground">{inr(getValue() as number | null)}</span>
    ),
  },
  {
    accessorKey: 'payment',
    header: 'Payment',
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
