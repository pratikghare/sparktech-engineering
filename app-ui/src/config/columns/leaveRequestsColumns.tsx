import type { ColumnDef } from '@tanstack/react-table'

export interface LeaveRequestRecord {
  id: number
  employeeId: string
  employeeName: string
  leaveType: string
  startDate: string
  endDate: string
  days: number
  reason: string | null
  status: string
  approvedBy: string | null
  approvedAt: string | null
  remarks: string | null
}

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-900/20 dark:text-amber-400',
  APPROVED: 'bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-900/20 dark:text-green-400',
  REJECTED: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-900/20 dark:text-red-400',
  CANCELLED: 'bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-400',
}

export const leaveRequestsColumns: ColumnDef<LeaveRequestRecord, unknown>[] = [
  {
    accessorKey: 'employeeName',
    header: 'Employee',
    enableSorting: true,
    cell: ({ row }) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.original.employeeName}</span>
        <span className="text-xs text-muted-foreground font-mono">{row.original.employeeId}</span>
      </div>
    ),
  },
  {
    accessorKey: 'leaveType',
    header: 'Type',
    enableSorting: true,
    cell: ({ getValue }) => (
      <span className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground whitespace-nowrap">
        {String(getValue())}
      </span>
    ),
  },
  {
    accessorKey: 'startDate',
    header: 'Start',
    enableSorting: true,
  },
  {
    accessorKey: 'endDate',
    header: 'End',
    enableSorting: true,
  },
  {
    accessorKey: 'days',
    header: 'Days',
    enableSorting: true,
    meta: { align: 'right' },
  },
  {
    accessorKey: 'reason',
    header: 'Reason',
    enableSorting: false,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      return v ? <span className="text-xs text-muted-foreground max-w-48 truncate inline-block">{v}</span> : <span className="text-muted-foreground">—</span>
    },
  },
  {
    accessorKey: 'status',
    header: 'Status',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue())
      const cls = STATUS_STYLES[v] ?? 'bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-400'
      return (
        <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${cls}`}>
          {v}
        </span>
      )
    },
  },
]
