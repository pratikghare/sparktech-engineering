import type { ColumnDef } from '@tanstack/react-table'
import { format } from 'date-fns'

export interface UserRecord {
  email: string
  employeeId: string
  firstName: string
  lastName: string
  phone: string | null
  designation: string | null
  roleId: number
  roleName: string
  status: string
  lastLogin: string | null
}

export const usersColumns: ColumnDef<UserRecord, unknown>[] = [
  {
    id: 'name',
    header: 'Name',
    accessorFn: (row) => `${row.firstName} ${row.lastName}`,
    enableSorting: true,
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.original.firstName} {row.original.lastName}</span>
        <span className="text-xs text-muted-foreground font-mono">{row.original.employeeId}</span>
      </div>
    ),
  },
  {
    accessorKey: 'email',
    header: 'Email',
    enableSorting: true,
    cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
  },
  {
    accessorKey: 'designation',
    header: 'Designation',
    enableSorting: false,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      return v ? <span>{v}</span> : <span className="text-muted-foreground">—</span>
    },
  },
  {
    accessorKey: 'roleName',
    header: 'Role',
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-mono font-medium text-muted-foreground whitespace-nowrap">
        {String(getValue())}
      </span>
    ),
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
  {
    accessorKey: 'lastLogin',
    header: 'Last Login',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = getValue() as string | null
      return v
        ? <span className="text-xs text-muted-foreground whitespace-nowrap">{format(new Date(v), 'dd MMM yyyy, h:mm a')}</span>
        : <span className="text-muted-foreground">—</span>
    },
  },
]
