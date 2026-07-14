import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon, DownloadIcon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable } from '@/components/dataTable'
import { labourColumns, type LabourRecord } from '@/config/columns/labourColumns'
import { LabourForm } from '@/components/forms/labourForm'
import { Button } from '@/components/ui/button'
import { LABOUR_PAYMENTS, CREATE_LABOUR, UPDATE_LABOUR, DELETE_LABOUR, DELETE_LABOURS } from '@/graphql/documents'

export default function Payments() {
  const { data, loading } = useQuery<{ labourPayments: LabourRecord[] }>(LABOUR_PAYMENTS)
  const [createLabour] = useMutation(CREATE_LABOUR, { refetchQueries: [{ query: LABOUR_PAYMENTS }] })
  const [updateLabour] = useMutation(UPDATE_LABOUR, { refetchQueries: [{ query: LABOUR_PAYMENTS }] })
  const [deleteLabour] = useMutation(DELETE_LABOUR, { refetchQueries: [{ query: LABOUR_PAYMENTS }] })
  const [deleteLabours] = useMutation(DELETE_LABOURS, { refetchQueries: [{ query: LABOUR_PAYMENTS }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<LabourRecord | null>(null)

  const tableData: LabourRecord[] = data?.labourPayments ?? []
  const nextId = useMemo(() => Math.max(0, ...tableData.map(r => r.id)) + 1, [tableData])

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
    { label: 'Export', icon: <DownloadIcon />, onClick: (rows: LabourRecord[]) => console.log('export', rows.length, 'rows') },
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
        defaultPageSize={20}
        exportFileName="labour-payments"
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
