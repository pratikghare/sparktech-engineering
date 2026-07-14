import type { ColumnDef } from '@tanstack/react-table'
import { format } from 'date-fns'

export interface AuditLogRecord {
  id: number
  email: string
  action: string
  entity: string
  entityId: string | null
  detail: string | null
  createdAt: string
}

const ACTION_STYLES: Record<string, string> = {
  CREATE: 'bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-900/20 dark:text-green-400',
  UPDATE: 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-900/20 dark:text-blue-400',
  DELETE: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-900/20 dark:text-red-400',
}

export const auditLogsColumns: ColumnDef<AuditLogRecord, unknown>[] = [
  {
    accessorKey: 'createdAt',
    header: 'Date',
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="whitespace-nowrap text-xs">{format(new Date(getValue() as string), 'dd MMM yyyy, h:mm:ss a')}</span>
    ),
  },
  {
    accessorKey: 'email',
    header: 'User',
    enableSorting: true,
    cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span>,
  },
  {
    accessorKey: 'action',
    header: 'Action',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue())
      return (
        <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${ACTION_STYLES[v] ?? 'bg-muted text-muted-foreground'}`}>
          {v}
        </span>
      )
    },
  },
  {
    accessorKey: 'entity',
    header: 'Entity',
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground whitespace-nowrap">
        {String(getValue())}
      </span>
    ),
  },
  {
    accessorKey: 'entityId',
    header: 'Entity ID',
    enableSorting: false,
    cell: ({ getValue }) => {
      const v = getValue() as string | null
      return v ? <span className="font-mono text-xs text-muted-foreground">{v}</span> : <span className="text-muted-foreground">—</span>
    },
  },
  {
    accessorKey: 'detail',
    header: 'Detail',
    enableSorting: false,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      return v ? <span className="text-xs text-muted-foreground">{v}</span> : <span className="text-muted-foreground">—</span>
    },
  },
]
