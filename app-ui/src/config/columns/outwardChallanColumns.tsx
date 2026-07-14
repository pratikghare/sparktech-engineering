import type { ColumnDef } from '@tanstack/react-table'

export interface OutwardChallanRecord {
  id: number
  challanNo: string | number
  date: string
  description: string
  qty: number | null
  thickness: string | null
  partyName: string
  inputWtPerPc: number | null
  totalWt: number | null
  rate: number | null
  total: number | null
}

const inr = (v: number | null) =>
  v == null ? '—' : `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const kg = (v: number | null) =>
  v == null ? '—' : `${v.toLocaleString('en-IN', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} kg`

const thicknessColor: Record<string, string> = {
  '2.5 MM': 'bg-purple-50 text-purple-700 ring-purple-600/20 dark:bg-purple-900/20 dark:text-purple-400',
  '3 MM': 'bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-900/20 dark:text-green-400',
  '4 MM': 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-900/20 dark:text-blue-400',
  '5 MM': 'bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-900/20 dark:text-orange-400',
  '6 MM': 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-900/20 dark:text-red-400',
  '8 MM': 'bg-gray-50 text-gray-700 ring-gray-600/20 dark:bg-gray-900/20 dark:text-gray-400',
}

export const outwardChallanColumns: ColumnDef<OutwardChallanRecord, unknown>[] = [
  {
    accessorKey: 'challanNo',
    header: 'Challan No.',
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
    accessorKey: 'description',
    header: 'Part Description',
    enableSorting: true,
    cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
  },
  {
    accessorKey: 'partyName',
    header: 'Party',
    enableSorting: true,
    cell: ({ getValue }) => <span>{String(getValue())}</span>,
  },
  {
    accessorKey: 'thickness',
    header: 'Thickness',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      const colorClass = thicknessColor[v] ?? 'bg-muted text-muted-foreground ring-border'
      return v ? (
        <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${colorClass}`}>
          {v}
        </span>
      ) : (
        <span className="text-muted-foreground">—</span>
      )
    },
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
    accessorKey: 'inputWtPerPc',
    header: 'Wt/Pc',
    enableSorting: true,
    meta: { align: 'right' },
    cell: ({ getValue }) => (
      <span className="text-muted-foreground text-xs">{kg(getValue() as number | null)}</span>
    ),
  },
  {
    accessorKey: 'totalWt',
    header: 'Total Wt',
    enableSorting: true,
    meta: { align: 'right' },
    cell: ({ getValue }) => <span>{kg(getValue() as number | null)}</span>,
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
    accessorKey: 'total',
    header: 'Total',
    enableSorting: true,
    meta: { align: 'right' },
    cell: ({ getValue }) => (
      <span className="font-semibold">{inr(getValue() as number | null)}</span>
    ),
  },
]
