import { useMemo, useState } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { itemsColumns, type ItemRecord } from '@/config/columns/itemsColumns'
import { ItemForm } from '@/components/forms/itemForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import { ITEMS, ITEMS_NEXT_ID, CREATE_ITEM, UPDATE_ITEM, DELETE_ITEM } from '@/graphql/documents'

export default function Items() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ items: { items: ItemRecord[]; pageInfo: PageInfo } }>(ITEMS, { variables, notifyOnNetworkStatusChange: true })
  const { data: nextIdData } = useQuery<{ itemsNextId: number }>(ITEMS_NEXT_ID)

  const [createItem] = useMutation(CREATE_ITEM, { refetchQueries: [{ query: ITEMS, variables }] })
  const [updateItem] = useMutation(UPDATE_ITEM, { refetchQueries: [{ query: ITEMS, variables }] })
  const [deleteItem] = useMutation(DELETE_ITEM, { refetchQueries: [{ query: ITEMS, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editRow, setEditRow] = useState<ItemRecord | null>(null)

  const tableData: ItemRecord[] = data?.items.items ?? []
  const pageInfo = data?.items.pageInfo
  const nextId = nextIdData?.itemsNextId ?? 1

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
        searchable
        pageInfo={pageInfo}
        {...tableProps}
        exportEndpoint="/items"
        exportParams={{ search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir }}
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
