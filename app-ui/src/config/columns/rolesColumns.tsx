import type { ColumnDef } from '@tanstack/react-table'

export interface Permission {
  code: string
  name: string
}

export interface RoleRecord {
  id: number
  name: string
  description: string | null
  status: string
  userCount: number
  permissions: Permission[]
}

export const rolesColumns: ColumnDef<RoleRecord, unknown>[] = [
  {
    accessorKey: 'name',
    header: 'Role Name',
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="font-medium font-mono text-xs">{String(getValue())}</span>
    ),
  },
  {
    accessorKey: 'description',
    header: 'Description',
    enableSorting: false,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      return v ? <span className="text-muted-foreground">{v}</span> : <span className="text-muted-foreground">—</span>
    },
  },
  {
    id: 'permissionCount',
    header: 'Permissions',
    accessorFn: (row) => row.permissions.length,
    enableSorting: false,
    meta: { align: 'center' },
    cell: ({ row }) => {
      const perms = row.original.permissions
      const isFullAccess = perms.some(p => p.code === '*')
      return (
        <span className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground whitespace-nowrap">
          {isFullAccess ? 'Full Access' : `${perms.length} permission${perms.length === 1 ? '' : 's'}`}
        </span>
      )
    },
  },
  {
    accessorKey: 'userCount',
    header: 'Users',
    enableSorting: true,
    meta: { align: 'center' },
    cell: ({ getValue }) => <span className="tabular-nums">{getValue() as number}</span>,
  },
  {
    accessorKey: 'status',
    header: 'Status',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue())
      const isActive = v === 'ACTIVE'
      return (
        <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
          isActive
            ? 'bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-900/20 dark:text-green-400'
            : 'bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-400'
        }`}>
          {v}
        </span>
      )
    },
  },
]
