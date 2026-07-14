import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { salesColumns, type SalesRecord } from '@/config/columns/salesColumns'
import { SaleForm } from '@/components/forms/saleForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import {
  SALES, SALES_FY_YEARS, SALES_NEXT_ID,
  CREATE_SALE, UPDATE_SALE, DELETE_SALE, DELETE_SALES,
} from '@/graphql/documents'

export default function Sales() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ sales: { items: SalesRecord[]; pageInfo: PageInfo } }>(SALES, { variables, notifyOnNetworkStatusChange: true })
  const { data: fyData } = useQuery<{ salesFyYears: string[] }>(SALES_FY_YEARS)
  const { data: nextIdData } = useQuery<{ salesNextId: number }>(SALES_NEXT_ID)

  const [createSale] = useMutation(CREATE_SALE, { refetchQueries: [{ query: SALES, variables }] })
  const [updateSale] = useMutation(UPDATE_SALE, { refetchQueries: [{ query: SALES, variables }] })
  const [deleteSale] = useMutation(DELETE_SALE, { refetchQueries: [{ query: SALES, variables }] })
  const [deleteSales] = useMutation(DELETE_SALES, { refetchQueries: [{ query: SALES, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<SalesRecord | null>(null)

  const tableData: SalesRecord[] = data?.sales.items ?? []
  const pageInfo = data?.sales.pageInfo
  const nextId = nextIdData?.salesNextId ?? 1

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
        pageInfo={pageInfo}
        {...tableProps}
        fyFilter
        fyOptions={fyData?.salesFyYears ?? []}
        exportEndpoint="/sales"
        exportParams={{
          search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir,
          fyYear: variables.fyYear, dateFrom: variables.dateFrom, dateTo: variables.dateTo,
        }}
        billedExport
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
