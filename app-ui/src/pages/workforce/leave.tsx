import { useMemo, useState } from 'react'
import { PencilIcon, Trash2Icon, CheckIcon, XIcon, BanIcon, CalendarX } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { Card, CardContent } from '@/components/ui/card'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { leaveRequestsColumns, type LeaveRequestRecord } from '@/config/columns/leaveRequestsColumns'
import { LeaveRequestForm } from '@/components/forms/leaveRequestForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import { cn } from '@/lib/utils'
import {
  LEAVE_REQUESTS, LEAVE_BALANCES, PENDING_LEAVE_COUNT, CREATE_LEAVE_REQUEST, UPDATE_LEAVE_REQUEST, DELETE_LEAVE_REQUEST,
  APPROVE_LEAVE_REQUEST, REJECT_LEAVE_REQUEST, CANCEL_LEAVE_REQUEST,
} from '@/graphql/documents'

interface LeaveBalance {
  leaveType: string
  allocated: number
  used: number
  remaining: number
}

function BalanceCard({ balance }: { balance: LeaveBalance }) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground">{balance.leaveType} Leave</p>
            <p className="mt-1 text-2xl font-bold tracking-tight">{balance.remaining}<span className="text-sm font-normal text-muted-foreground"> / {balance.allocated} left</span></p>
            <p className="mt-0.5 text-xs text-muted-foreground">{balance.used} used this year</p>
          </div>
          <div className={cn('shrink-0 rounded-lg p-2.5 bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400')}>
            <CalendarX className="size-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function Leave() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ leaveRequests: { items: LeaveRequestRecord[]; pageInfo: PageInfo } }>(LEAVE_REQUESTS, { variables, notifyOnNetworkStatusChange: true })
  const { data: balanceData } = useQuery<{ leaveBalances: LeaveBalance[] }>(LEAVE_BALANCES)

  const [createLeaveRequest] = useMutation(CREATE_LEAVE_REQUEST, { refetchQueries: [{ query: LEAVE_REQUESTS, variables }, { query: PENDING_LEAVE_COUNT }] })
  const [updateLeaveRequest] = useMutation(UPDATE_LEAVE_REQUEST, { refetchQueries: [{ query: LEAVE_REQUESTS, variables }] })
  const [deleteLeaveRequest] = useMutation(DELETE_LEAVE_REQUEST, { refetchQueries: [{ query: LEAVE_REQUESTS, variables }, { query: PENDING_LEAVE_COUNT }] })
  const [approveLeaveRequest] = useMutation(APPROVE_LEAVE_REQUEST, { refetchQueries: [{ query: LEAVE_REQUESTS, variables }, { query: LEAVE_BALANCES }, { query: PENDING_LEAVE_COUNT }] })
  const [rejectLeaveRequest] = useMutation(REJECT_LEAVE_REQUEST, { refetchQueries: [{ query: LEAVE_REQUESTS, variables }, { query: PENDING_LEAVE_COUNT }] })
  const [cancelLeaveRequest] = useMutation(CANCEL_LEAVE_REQUEST, { refetchQueries: [{ query: LEAVE_REQUESTS, variables }, { query: LEAVE_BALANCES }, { query: PENDING_LEAVE_COUNT }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editRow, setEditRow] = useState<LeaveRequestRecord | null>(null)

  const tableData: LeaveRequestRecord[] = data?.leaveRequests.items ?? []
  const pageInfo = data?.leaveRequests.pageInfo
  const balances = balanceData?.leaveBalances ?? []

  const rowActions = useMemo(() => [
    {
      label: 'Approve', icon: <CheckIcon />,
      onClick: (row: LeaveRequestRecord) => approveLeaveRequest({ variables: { id: row.id } }),
      hidden: (row: LeaveRequestRecord) => row.status !== 'PENDING',
    },
    {
      label: 'Reject', icon: <XIcon />,
      onClick: (row: LeaveRequestRecord) => rejectLeaveRequest({ variables: { id: row.id } }),
      hidden: (row: LeaveRequestRecord) => row.status !== 'PENDING',
    },
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: LeaveRequestRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
      hidden: (row: LeaveRequestRecord) => row.status !== 'PENDING',
      separator: true,
    },
    {
      label: 'Cancel', icon: <BanIcon />,
      onClick: (row: LeaveRequestRecord) => cancelLeaveRequest({ variables: { id: row.id } }),
      hidden: (row: LeaveRequestRecord) => row.status !== 'PENDING' && row.status !== 'APPROVED',
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: LeaveRequestRecord) => deleteLeaveRequest({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
      hidden: (row: LeaveRequestRecord) => row.status !== 'PENDING' && row.status !== 'CANCELLED',
    },
  ], [approveLeaveRequest, rejectLeaveRequest, cancelLeaveRequest, deleteLeaveRequest])

  async function handleSave(fields: { employeeId: string; leaveType: string; startDate: string; endDate: string; reason: string }) {
    if (formMode === 'edit' && editRow) {
      await updateLeaveRequest({ variables: { id: editRow.id, input: fields } })
    } else {
      await createLeaveRequest({ variables: { input: fields } })
    }
  }

  return (
    <div className="flex flex-1 flex-col min-h-0 gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 shrink-0">
        {balances.map(b => <BalanceCard key={b.leaveType} balance={b} />)}
      </div>

      <DataTable
        data={tableData}
        columns={leaveRequestsColumns}
        rowActions={rowActions}
        searchable
        dateKey="startDate"
        pageInfo={pageInfo}
        {...tableProps}
        exportEndpoint="/leave-requests"
        exportParams={{ search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir, dateFrom: variables.dateFrom, dateTo: variables.dateTo }}
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + New Leave Request
          </Button>
        }
      />
      <LeaveRequestForm
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        initialData={editRow}
        onSave={handleSave}
      />
    </div>
  )
}
