import type { ColumnDef } from '@tanstack/react-table'

export interface PartyRecord {
  id: number
  name: string
  gstin: string
}

export const partiesColumns: ColumnDef<PartyRecord, unknown>[] = [
  {
    accessorKey: 'name',
    header: 'Party Name',
    enableSorting: true,
    cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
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
        <span className="text-muted-foreground text-xs">—</span>
      )
    },
  },
]
