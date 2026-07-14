import type { ColumnDef } from '@tanstack/react-table'

export interface AttendanceRecord {
  id: number
  employeeId: string
  employeeName: string
  date: string
  status: string
  remarks: string | null
}

const STATUS_STYLES: Record<string, string> = {
  PRESENT: 'bg-green-50 text-green-700 ring-green-600/20 dark:bg-green-900/20 dark:text-green-400',
  ABSENT: 'bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-900/20 dark:text-red-400',
  HALF_DAY: 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-900/20 dark:text-amber-400',
  LEAVE: 'bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-900/20 dark:text-blue-400',
  HOLIDAY: 'bg-purple-50 text-purple-700 ring-purple-600/20 dark:bg-purple-900/20 dark:text-purple-400',
}

export const attendanceColumns: ColumnDef<AttendanceRecord, unknown>[] = [
  {
    accessorKey: 'date',
    header: 'Date',
    enableSorting: true,
  },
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
    accessorKey: 'status',
    header: 'Status',
    enableSorting: true,
    cell: ({ getValue }) => {
      const v = String(getValue())
      const cls = STATUS_STYLES[v] ?? 'bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-400'
      return (
        <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${cls}`}>
          {v.replace('_', ' ')}
        </span>
      )
    },
  },
  {
    accessorKey: 'remarks',
    header: 'Remarks',
    enableSorting: false,
    cell: ({ getValue }) => {
      const v = String(getValue() ?? '')
      return v ? <span className="text-xs text-muted-foreground">{v}</span> : <span className="text-muted-foreground">—</span>
    },
  },
]
