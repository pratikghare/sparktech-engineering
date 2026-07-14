import type { ColumnDef } from '@tanstack/react-table'

export interface EmployeeRecord {
  id: string
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
  designation: string | null
  siteName: string | null
  status: string
}

export const employeesColumns: ColumnDef<EmployeeRecord, unknown>[] = [
  {
    id: 'name',
    header: 'Name',
    accessorFn: (row) => `${row.firstName} ${row.lastName}`,
    enableSorting: true,
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.original.firstName} {row.original.lastName}</span>
        <span className="text-xs text-muted-foreground font-mono">{row.original.id}</span>
      </div>
    ),
  },
  {
    accessorKey: 'phone',
    header: 'Phone',
    enableSorting: false,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      return v ? <span className="text-xs">{v}</span> : <span className="text-muted-foreground">—</span>
    },
  },
  {
    accessorKey: 'designation',
    header: 'Designation',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      return v ? <span>{v}</span> : <span className="text-muted-foreground">—</span>
    },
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
  {
    accessorKey: 'status',
    header: 'Status',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue())
      const cls = v === 'ACTIVE'
        ? 'bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-900/20 dark:text-green-400'
        : v === 'INACTIVE'
        ? 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-900/20 dark:text-amber-400'
        : 'bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-400'
      return (
        <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}>
          {v}
        </span>
      )
    },
  },
]
