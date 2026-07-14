import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon, DownloadIcon, PrinterIcon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable } from '@/components/dataTable'
import { outwardChallanColumns, type OutwardChallanRecord } from '@/config/columns/outwardChallanColumns'
import { OutwardChallanForm } from '@/components/forms/outwardChallanForm'
import { Button } from '@/components/ui/button'
import { OUTWARD_CHALLANS, CREATE_OUTWARD_CHALLAN, UPDATE_OUTWARD_CHALLAN, DELETE_OUTWARD_CHALLAN, DELETE_OUTWARD_CHALLANS } from '@/graphql/documents'

export default function Outward() {
  const { data, loading } = useQuery<{ outwardChallans: OutwardChallanRecord[] }>(OUTWARD_CHALLANS)
  const [createOutwardChallan] = useMutation(CREATE_OUTWARD_CHALLAN, { refetchQueries: [{ query: OUTWARD_CHALLANS }] })
  const [updateOutwardChallan] = useMutation(UPDATE_OUTWARD_CHALLAN, { refetchQueries: [{ query: OUTWARD_CHALLANS }] })
  const [deleteOutwardChallan] = useMutation(DELETE_OUTWARD_CHALLAN, { refetchQueries: [{ query: OUTWARD_CHALLANS }] })
  const [deleteOutwardChallans] = useMutation(DELETE_OUTWARD_CHALLANS, { refetchQueries: [{ query: OUTWARD_CHALLANS }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<OutwardChallanRecord | null>(null)

  const tableData: OutwardChallanRecord[] = data?.outwardChallans ?? []
  const nextId = useMemo(() => Math.max(0, ...tableData.map(r => r.id)) + 1, [tableData])
  const nextChallanNo = useMemo(() => Math.max(0, ...tableData.map(r => Number(r.challanNo) || 0)) + 1, [tableData])

  const rowActions = useMemo(() => [
    {
      label: 'View', icon: <EyeIcon />,
      onClick: (row: OutwardChallanRecord) => { setEditRow(row); setFormMode('view'); setFormOpen(true) },
    },
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: OutwardChallanRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    { label: 'Print Challan', icon: <PrinterIcon />, onClick: (row: OutwardChallanRecord) => console.log('print', row), separator: true },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: OutwardChallanRecord) => deleteOutwardChallan({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteOutwardChallan])

  const bulkActions = useMemo(() => [
    { label: 'Export', icon: <DownloadIcon />, onClick: (rows: OutwardChallanRecord[]) => console.log('export', rows.length, 'rows') },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (rows: OutwardChallanRecord[]) => deleteOutwardChallans({ variables: { ids: rows.map(r => r.id) } }),
      variant: 'destructive' as const,
    },
  ], [deleteOutwardChallans])

  async function handleSave(record: OutwardChallanRecord) {
    const { id, challanNo: _challanNo, ...input } = record
    if (formMode === 'edit') {
      await updateOutwardChallan({ variables: { id, input } })
    } else {
      await createOutwardChallan({ variables: { input } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={outwardChallanColumns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        searchable
        dateKey="date"
        defaultPageSize={20}
        exportFileName="outward-challans"
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + New Challan
          </Button>
        }
      />
      <OutwardChallanForm
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        initialData={editRow}
        nextId={nextId}
        nextChallanNo={nextChallanNo}
        onSave={handleSave}
      />
    </>
  )
}
