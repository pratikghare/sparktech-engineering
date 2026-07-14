import { useMemo, useState } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { employeesColumns, type EmployeeRecord } from '@/config/columns/employeesColumns'
import { EmployeeForm } from '@/components/forms/employeeForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import { EMPLOYEES, EMPLOYEES_NEXT_ID, CREATE_EMPLOYEE, UPDATE_EMPLOYEE, DELETE_EMPLOYEE } from '@/graphql/documents'

export default function Employees() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ employees: { items: EmployeeRecord[]; pageInfo: PageInfo } }>(EMPLOYEES, { variables, notifyOnNetworkStatusChange: true })
  const { data: nextIdData } = useQuery<{ employeesNextId: string }>(EMPLOYEES_NEXT_ID)

  const [createEmployee] = useMutation(CREATE_EMPLOYEE, { refetchQueries: [{ query: EMPLOYEES, variables }] })
  const [updateEmployee] = useMutation(UPDATE_EMPLOYEE, { refetchQueries: [{ query: EMPLOYEES, variables }] })
  const [deleteEmployee] = useMutation(DELETE_EMPLOYEE, { refetchQueries: [{ query: EMPLOYEES, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editRow, setEditRow] = useState<EmployeeRecord | null>(null)

  const tableData: EmployeeRecord[] = data?.employees.items ?? []
  const pageInfo = data?.employees.pageInfo
  const nextId = nextIdData?.employeesNextId ?? 'EMP001'

  const rowActions = useMemo(() => [
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: EmployeeRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: EmployeeRecord) => deleteEmployee({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
      hidden: (row: EmployeeRecord) => row.status === 'DELETED',
    },
  ], [deleteEmployee])

  async function handleSave(fields: { firstName: string; lastName: string; email: string; phone: string; designation: string; siteName: string; status: string }) {
    if (formMode === 'edit' && editRow) {
      await updateEmployee({ variables: { id: editRow.id, input: fields } })
    } else {
      await createEmployee({ variables: { input: fields } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={employeesColumns}
        rowActions={rowActions}
        searchable
        pageInfo={pageInfo}
        {...tableProps}
        exportEndpoint="/employees"
        exportParams={{ search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir }}
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + New Employee
          </Button>
        }
      />
      <EmployeeForm
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        initialData={editRow}
        nextId={nextId}
        onSave={handleSave}
      />
    </>
  )
}
