import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon, DownloadIcon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable } from '@/components/dataTable'
import { purchasesColumns, type PurchaseRecord } from '@/config/columns/purchasesColumns'
import { SaleForm } from '@/components/forms/saleForm'
import { type SalesRecord } from '@/config/columns/salesColumns'
import { Button } from '@/components/ui/button'
import { PURCHASES, CREATE_PURCHASE, UPDATE_PURCHASE, DELETE_PURCHASE, DELETE_PURCHASES } from '@/graphql/documents'

export default function Purchases() {
  const { data, loading } = useQuery<{ purchases: PurchaseRecord[] }>(PURCHASES)
  const [createPurchase] = useMutation(CREATE_PURCHASE, { refetchQueries: [{ query: PURCHASES }] })
  const [updatePurchase] = useMutation(UPDATE_PURCHASE, { refetchQueries: [{ query: PURCHASES }] })
  const [deletePurchase] = useMutation(DELETE_PURCHASE, { refetchQueries: [{ query: PURCHASES }] })
  const [deletePurchases] = useMutation(DELETE_PURCHASES, { refetchQueries: [{ query: PURCHASES }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<PurchaseRecord | null>(null)

  const tableData: PurchaseRecord[] = data?.purchases ?? []
  const nextId = useMemo(() => Math.max(0, ...tableData.map(r => r.id)) + 1, [tableData])

  const rowActions = useMemo(() => [
    {
      label: 'View', icon: <EyeIcon />,
      onClick: (row: PurchaseRecord) => { setEditRow(row); setFormMode('view'); setFormOpen(true) },
    },
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: PurchaseRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: PurchaseRecord) => deletePurchase({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
    },
  ], [deletePurchase])

  const bulkActions = useMemo(() => [
    { label: 'Export', icon: <DownloadIcon />, onClick: (rows: PurchaseRecord[]) => console.log('export', rows.length, 'rows') },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (rows: PurchaseRecord[]) => deletePurchases({ variables: { ids: rows.map(r => r.id) } }),
      variant: 'destructive' as const,
    },
  ], [deletePurchases])

  async function handleSave(record: SalesRecord) {
    const { id, ...input } = record
    if (formMode === 'edit') {
      await updatePurchase({ variables: { id, input } })
    } else {
      await createPurchase({ variables: { input } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={purchasesColumns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        searchable
        dateKey="date"
        defaultPageSize={20}
        exportFileName="purchases"
        billedExport
        billedEntityLabel="Purchases"
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + New Purchase
          </Button>
        }
      />
      <SaleForm
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        entityLabel="Purchase"
        initialData={editRow}
        nextId={nextId}
        onSave={handleSave}
      />
    </>
  )
}
