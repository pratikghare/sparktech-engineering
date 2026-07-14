import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon, DownloadIcon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable } from '@/components/dataTable'
import { materialInwardColumns, type MaterialInwardRecord } from '@/config/columns/materialInwardColumns'
import { MaterialInwardForm } from '@/components/forms/materialInwardForm'
import { Button } from '@/components/ui/button'
import { MATERIAL_INWARD, CREATE_MATERIAL_INWARD, UPDATE_MATERIAL_INWARD, DELETE_MATERIAL_INWARD, DELETE_MATERIAL_INWARDS } from '@/graphql/documents'

export default function Inward() {
  const { data, loading } = useQuery<{ materialInward: MaterialInwardRecord[] }>(MATERIAL_INWARD)
  const [createMaterialInward] = useMutation(CREATE_MATERIAL_INWARD, { refetchQueries: [{ query: MATERIAL_INWARD }] })
  const [updateMaterialInward] = useMutation(UPDATE_MATERIAL_INWARD, { refetchQueries: [{ query: MATERIAL_INWARD }] })
  const [deleteMaterialInward] = useMutation(DELETE_MATERIAL_INWARD, { refetchQueries: [{ query: MATERIAL_INWARD }] })
  const [deleteMaterialInwards] = useMutation(DELETE_MATERIAL_INWARDS, { refetchQueries: [{ query: MATERIAL_INWARD }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<MaterialInwardRecord | null>(null)

  const tableData: MaterialInwardRecord[] = data?.materialInward ?? []
  const nextId = useMemo(() => Math.max(0, ...tableData.map(r => r.id)) + 1, [tableData])

  const rowActions = useMemo(() => [
    {
      label: 'View', icon: <EyeIcon />,
      onClick: (row: MaterialInwardRecord) => { setEditRow(row); setFormMode('view'); setFormOpen(true) },
    },
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: MaterialInwardRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: MaterialInwardRecord) => deleteMaterialInward({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteMaterialInward])

  const bulkActions = useMemo(() => [
    { label: 'Export', icon: <DownloadIcon />, onClick: (rows: MaterialInwardRecord[]) => console.log('export', rows.length, 'rows') },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (rows: MaterialInwardRecord[]) => deleteMaterialInwards({ variables: { ids: rows.map(r => r.id) } }),
      variant: 'destructive' as const,
    },
  ], [deleteMaterialInwards])

  async function handleSave(record: MaterialInwardRecord) {
    const { id, ...input } = record
    if (formMode === 'edit') {
      await updateMaterialInward({ variables: { id, input } })
    } else {
      await createMaterialInward({ variables: { input } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={materialInwardColumns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        searchable
        dateKey="date"
        defaultPageSize={20}
        exportFileName="material-inward"
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + Add Inward
          </Button>
        }
      />
      <MaterialInwardForm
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
