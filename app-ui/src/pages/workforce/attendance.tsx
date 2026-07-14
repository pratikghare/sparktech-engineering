import { useMemo, useState } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { attendanceColumns, type AttendanceRecord } from '@/config/columns/attendanceColumns'
import { AttendanceForm } from '@/components/forms/attendanceForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import { ATTENDANCE, CREATE_ATTENDANCE, UPDATE_ATTENDANCE, DELETE_ATTENDANCE, DELETE_ATTENDANCES } from '@/graphql/documents'

export default function Attendance() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ attendance: { items: AttendanceRecord[]; pageInfo: PageInfo } }>(ATTENDANCE, { variables, notifyOnNetworkStatusChange: true })

  const [createAttendance] = useMutation(CREATE_ATTENDANCE, { refetchQueries: [{ query: ATTENDANCE, variables }] })
  const [updateAttendance] = useMutation(UPDATE_ATTENDANCE, { refetchQueries: [{ query: ATTENDANCE, variables }] })
  const [deleteAttendance] = useMutation(DELETE_ATTENDANCE, { refetchQueries: [{ query: ATTENDANCE, variables }] })
  const [deleteAttendances] = useMutation(DELETE_ATTENDANCES, { refetchQueries: [{ query: ATTENDANCE, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editRow, setEditRow] = useState<AttendanceRecord | null>(null)

  const tableData: AttendanceRecord[] = data?.attendance.items ?? []
  const pageInfo = data?.attendance.pageInfo

  const rowActions = useMemo(() => [
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: AttendanceRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: AttendanceRecord) => deleteAttendance({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteAttendance])

  const bulkActions = useMemo(() => [
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (rows: AttendanceRecord[]) => deleteAttendances({ variables: { ids: rows.map(r => r.id) } }),
      variant: 'destructive' as const,
    },
  ], [deleteAttendances])

  async function handleSave(fields: { employeeId: string; date: string; status: string; remarks: string }) {
    if (formMode === 'edit' && editRow) {
      await updateAttendance({ variables: { id: editRow.id, input: fields } })
    } else {
      await createAttendance({ variables: { input: fields } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={attendanceColumns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        searchable
        dateKey="date"
        pageInfo={pageInfo}
        {...tableProps}
        exportEndpoint="/attendance"
        exportParams={{ search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir, dateFrom: variables.dateFrom, dateTo: variables.dateTo }}
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + Mark Attendance
          </Button>
        }
      />
      <AttendanceForm
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        initialData={editRow}
        onSave={handleSave}
      />
    </>
  )
}
