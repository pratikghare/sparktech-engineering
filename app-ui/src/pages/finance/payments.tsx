import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { labourColumns, type LabourRecord } from '@/config/columns/labourColumns'
import { LabourForm } from '@/components/forms/labourForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import { LABOUR_PAYMENTS, LABOUR_NEXT_ID, CREATE_LABOUR, UPDATE_LABOUR, DELETE_LABOUR, DELETE_LABOURS } from '@/graphql/documents'

export default function Payments() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ labourPayments: { items: LabourRecord[]; pageInfo: PageInfo } }>(LABOUR_PAYMENTS, { variables, notifyOnNetworkStatusChange: true })
  const { data: nextIdData } = useQuery<{ labourNextId: number }>(LABOUR_NEXT_ID)

  const [createLabour] = useMutation(CREATE_LABOUR, { refetchQueries: [{ query: LABOUR_PAYMENTS, variables }] })
  const [updateLabour] = useMutation(UPDATE_LABOUR, { refetchQueries: [{ query: LABOUR_PAYMENTS, variables }] })
  const [deleteLabour] = useMutation(DELETE_LABOUR, { refetchQueries: [{ query: LABOUR_PAYMENTS, variables }] })
  const [deleteLabours] = useMutation(DELETE_LABOURS, { refetchQueries: [{ query: LABOUR_PAYMENTS, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<LabourRecord | null>(null)

  const tableData: LabourRecord[] = data?.labourPayments.items ?? []
  const pageInfo = data?.labourPayments.pageInfo
  const nextId = nextIdData?.labourNextId ?? 1

  const rowActions = useMemo(() => [
    {
      label: 'View', icon: <EyeIcon />,
      onClick: (row: LabourRecord) => { setEditRow(row); setFormMode('view'); setFormOpen(true) },
    },
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: LabourRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: LabourRecord) => deleteLabour({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteLabour])

  const bulkActions = useMemo(() => [
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (rows: LabourRecord[]) => deleteLabours({ variables: { ids: rows.map(r => r.id) } }),
      variant: 'destructive' as const,
    },
  ], [deleteLabours])

  async function handleSave(record: LabourRecord) {
    const { id, ...input } = record
    if (formMode === 'edit') {
      await updateLabour({ variables: { id, input } })
    } else {
      await createLabour({ variables: { input } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={labourColumns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        searchable
        dateKey="date"
        pageInfo={pageInfo}
        {...tableProps}
        exportEndpoint="/labour"
        exportParams={{
          search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir,
          dateFrom: variables.dateFrom, dateTo: variables.dateTo,
        }}
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + Add Payment
          </Button>
        }
      />
      <LabourForm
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
