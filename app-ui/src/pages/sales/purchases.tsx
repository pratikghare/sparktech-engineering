import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { purchasesColumns, type PurchaseRecord } from '@/config/columns/purchasesColumns'
import { SaleForm } from '@/components/forms/saleForm'
import { type SalesRecord } from '@/config/columns/salesColumns'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import {
  PURCHASES, PURCHASES_FY_YEARS, PURCHASES_NEXT_ID,
  CREATE_PURCHASE, UPDATE_PURCHASE, DELETE_PURCHASE, DELETE_PURCHASES,
} from '@/graphql/documents'

export default function Purchases() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ purchases: { items: PurchaseRecord[]; pageInfo: PageInfo } }>(PURCHASES, { variables, notifyOnNetworkStatusChange: true })
  const { data: fyData } = useQuery<{ purchasesFyYears: string[] }>(PURCHASES_FY_YEARS)
  const { data: nextIdData } = useQuery<{ purchasesNextId: number }>(PURCHASES_NEXT_ID)

  const [createPurchase] = useMutation(CREATE_PURCHASE, { refetchQueries: [{ query: PURCHASES, variables }] })
  const [updatePurchase] = useMutation(UPDATE_PURCHASE, { refetchQueries: [{ query: PURCHASES, variables }] })
  const [deletePurchase] = useMutation(DELETE_PURCHASE, { refetchQueries: [{ query: PURCHASES, variables }] })
  const [deletePurchases] = useMutation(DELETE_PURCHASES, { refetchQueries: [{ query: PURCHASES, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<PurchaseRecord | null>(null)

  const tableData: PurchaseRecord[] = data?.purchases.items ?? []
  const pageInfo = data?.purchases.pageInfo
  const nextId = nextIdData?.purchasesNextId ?? 1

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
        pageInfo={pageInfo}
        {...tableProps}
        fyFilter
        fyOptions={fyData?.purchasesFyYears ?? []}
        exportEndpoint="/purchases"
        exportParams={{
          search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir,
          fyYear: variables.fyYear, dateFrom: variables.dateFrom, dateTo: variables.dateTo,
        }}
        billedExport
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
