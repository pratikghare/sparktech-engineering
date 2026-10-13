import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { materialInwardColumns, type MaterialInwardRecord } from '@/config/columns/materialInwardColumns'
import { MaterialInwardForm } from '@/components/forms/materialInwardForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import { MATERIAL_INWARD, MATERIAL_INWARD_NEXT_ID, CREATE_MATERIAL_INWARD, UPDATE_MATERIAL_INWARD, DELETE_MATERIAL_INWARD, DELETE_MATERIAL_INWARDS } from '@/graphql/documents'

export default function Inward() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ materialInward: { items: MaterialInwardRecord[]; pageInfo: PageInfo } }>(MATERIAL_INWARD, { variables, notifyOnNetworkStatusChange: true })
  const { data: nextIdData } = useQuery<{ materialInwardNextId: number }>(MATERIAL_INWARD_NEXT_ID)

  const [createMaterialInward] = useMutation(CREATE_MATERIAL_INWARD, { refetchQueries: [{ query: MATERIAL_INWARD, variables }] })
  const [updateMaterialInward] = useMutation(UPDATE_MATERIAL_INWARD, { refetchQueries: [{ query: MATERIAL_INWARD, variables }] })
  const [deleteMaterialInward] = useMutation(DELETE_MATERIAL_INWARD, { refetchQueries: [{ query: MATERIAL_INWARD, variables }] })
  const [deleteMaterialInwards] = useMutation(DELETE_MATERIAL_INWARDS, { refetchQueries: [{ query: MATERIAL_INWARD, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<MaterialInwardRecord | null>(null)

  const tableData: MaterialInwardRecord[] = data?.materialInward.items ?? []
  const pageInfo = data?.materialInward.pageInfo
  const nextId = nextIdData?.materialInwardNextId ?? 1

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
        pageInfo={pageInfo}
        {...tableProps}
        exportEndpoint="/material-inward"
        exportParams={{
          search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir,
          dateFrom: variables.dateFrom, dateTo: variables.dateTo,
        }}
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
