import type { ColumnDef } from '@tanstack/react-table'

export interface SiteRecord {
  id: number
  name: string
}

export const sitesColumns: ColumnDef<SiteRecord, unknown>[] = [
  {
    accessorKey: 'name',
    header: 'Site Name',
    enableSorting: true,
    cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
  },
]
