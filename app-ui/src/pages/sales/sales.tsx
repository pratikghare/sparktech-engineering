import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon, DownloadIcon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable } from '@/components/dataTable'
import { salesColumns, type SalesRecord } from '@/config/columns/salesColumns'
import { SaleForm } from '@/components/forms/saleForm'
import { Button } from '@/components/ui/button'
import { SALES, CREATE_SALE, UPDATE_SALE, DELETE_SALE, DELETE_SALES } from '@/graphql/documents'

export default function Sales() {
  const { data, loading } = useQuery<{ sales: SalesRecord[] }>(SALES)
  const [createSale] = useMutation(CREATE_SALE, { refetchQueries: [{ query: SALES }] })
  const [updateSale] = useMutation(UPDATE_SALE, { refetchQueries: [{ query: SALES }] })
  const [deleteSale] = useMutation(DELETE_SALE, { refetchQueries: [{ query: SALES }] })
  const [deleteSales] = useMutation(DELETE_SALES, { refetchQueries: [{ query: SALES }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<SalesRecord | null>(null)

  const tableData: SalesRecord[] = data?.sales ?? []
  const nextId = useMemo(() => Math.max(0, ...tableData.map(r => r.id)) + 1, [tableData])

  const rowActions = useMemo(() => [
    {
      label: 'View', icon: <EyeIcon />,
      onClick: (row: SalesRecord) => { setEditRow(row); setFormMode('view'); setFormOpen(true) },
    },
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: SalesRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: SalesRecord) => deleteSale({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteSale])

  const bulkActions = useMemo(() => [
    { label: 'Export', icon: <DownloadIcon />, onClick: (rows: SalesRecord[]) => console.log('export', rows.length, 'rows') },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (rows: SalesRecord[]) => deleteSales({ variables: { ids: rows.map(r => r.id) } }),
      variant: 'destructive' as const,
    },
  ], [deleteSales])

  async function handleSave(record: SalesRecord) {
    const { id, ...input } = record
    if (formMode === 'edit') {
      await updateSale({ variables: { id, input } })
    } else {
      await createSale({ variables: { input } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={salesColumns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        searchable
        dateKey="date"
        defaultPageSize={20}
        exportFileName="sales"
        billedExport
        billedEntityLabel="Sales"
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + New Sale
          </Button>
        }
      />
      <SaleForm
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        entityLabel="Sale"
        initialData={editRow}
        nextId={nextId}
        onSave={handleSave}
      />
    </>
  )
}
