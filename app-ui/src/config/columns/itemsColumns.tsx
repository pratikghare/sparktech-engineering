import type { ColumnDef } from '@tanstack/react-table'

export interface ItemRecord {
  id: number
  name: string
  category: string
}

export const itemsColumns: ColumnDef<ItemRecord, unknown>[] = [
  {
    accessorKey: 'name',
    header: 'Item / Material',
    enableSorting: true,
    cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span>,
  },
  {
    accessorKey: 'category',
    header: 'Category',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue())
      const color = v === 'Material'
        ? 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-900/20 dark:text-blue-400'
        : 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-900/20 dark:text-amber-400'
      return (
        <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${color}`}>
          {v}
        </span>
      )
    },
  },
]
