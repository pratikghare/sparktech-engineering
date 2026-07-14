import { useMemo, useState } from 'react'
import { PencilIcon, Trash2Icon, DownloadIcon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable } from '@/components/dataTable'
import { itemsColumns, type ItemRecord } from '@/config/columns/itemsColumns'
import { ItemForm } from '@/components/forms/itemForm'
import { Button } from '@/components/ui/button'
import { ITEMS, CREATE_ITEM, UPDATE_ITEM, DELETE_ITEM } from '@/graphql/documents'

export default function Items() {
  const { data, loading } = useQuery<{ items: ItemRecord[] }>(ITEMS)
  const [createItem] = useMutation(CREATE_ITEM, { refetchQueries: [{ query: ITEMS }] })
  const [updateItem] = useMutation(UPDATE_ITEM, { refetchQueries: [{ query: ITEMS }] })
  const [deleteItem] = useMutation(DELETE_ITEM, { refetchQueries: [{ query: ITEMS }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editRow, setEditRow] = useState<ItemRecord | null>(null)

  const tableData: ItemRecord[] = data?.items ?? []
  const nextId = useMemo(() => Math.max(0, ...tableData.map(r => r.id)) + 1, [tableData])

  const rowActions = useMemo(() => [
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: ItemRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: ItemRecord) => deleteItem({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteItem])

  const bulkActions = useMemo(() => [
    { label: 'Export', icon: <DownloadIcon />, onClick: (rows: ItemRecord[]) => console.log('export', rows.length) },
  ], [])

  async function handleSave(record: ItemRecord) {
    const { id, ...input } = record
    if (formMode === 'edit') {
      await updateItem({ variables: { id, input } })
    } else {
      await createItem({ variables: { input } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={itemsColumns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        searchable
        defaultPageSize={20}
        exportFileName="items"
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + New Item
          </Button>
        }
      />
      <ItemForm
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
