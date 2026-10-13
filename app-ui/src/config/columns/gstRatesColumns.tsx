import type { ColumnDef } from '@tanstack/react-table'

export interface GstRateRecord {
  id: number
  rate: number
  type: string
  cgstRate: number
  sgstRate: number
  igstRate: number
}

export const gstRatesColumns: ColumnDef<GstRateRecord, unknown>[] = [
  {
    accessorKey: 'rate',
    header: 'GST Rate',
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="font-semibold">{getValue() as number}%</span>
    ),
  },
  {
    accessorKey: 'type',
    header: 'Type',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue())
      const isIgst = v === 'IGST'
      return (
        <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
          isIgst
            ? 'bg-purple-50 text-purple-700 ring-purple-600/20 dark:bg-purple-900/20 dark:text-purple-400'
            : 'bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-900/20 dark:text-green-400'
        }`}>
          {v}
        </span>
      )
    },
  },
  {
    accessorKey: 'cgstRate',
    header: 'CGST',
    enableSorting: false,
    meta: { align: 'right' },
    cell: ({ getValue }) => {
      const v = getValue() as number
      return v > 0
        ? <span className="text-muted-foreground">{v}%</span>
        : <span className="text-muted-foreground text-xs">—</span>
    },
  },
  {
    accessorKey: 'sgstRate',
    header: 'SGST',
    enableSorting: false,
    meta: { align: 'right' },
    cell: ({ getValue }) => {
      const v = getValue() as number
      return v > 0
        ? <span className="text-muted-foreground">{v}%</span>
        : <span className="text-muted-foreground text-xs">—</span>
    },
  },
  {
    accessorKey: 'igstRate',
    header: 'IGST',
    enableSorting: false,
    meta: { align: 'right' },
    cell: ({ getValue }) => {
      const v = getValue() as number
      return v > 0
        ? <span className="text-muted-foreground">{v}%</span>
        : <span className="text-muted-foreground text-xs">—</span>
    },
  },
]
