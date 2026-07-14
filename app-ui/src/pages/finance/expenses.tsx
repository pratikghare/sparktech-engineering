import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon, DownloadIcon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable } from '@/components/dataTable'
import { siteExpensesColumns, type SiteExpenseRecord } from '@/config/columns/siteExpensesColumns'
import { SiteExpenseForm } from '@/components/forms/siteExpenseForm'
import { Button } from '@/components/ui/button'
import { SITE_EXPENSES, CREATE_SITE_EXPENSE, UPDATE_SITE_EXPENSE, DELETE_SITE_EXPENSE, DELETE_SITE_EXPENSES } from '@/graphql/documents'

export default function Expenses() {
  const { data, loading } = useQuery<{ siteExpenses: SiteExpenseRecord[] }>(SITE_EXPENSES)
  const [createSiteExpense] = useMutation(CREATE_SITE_EXPENSE, { refetchQueries: [{ query: SITE_EXPENSES }] })
  const [updateSiteExpense] = useMutation(UPDATE_SITE_EXPENSE, { refetchQueries: [{ query: SITE_EXPENSES }] })
  const [deleteSiteExpense] = useMutation(DELETE_SITE_EXPENSE, { refetchQueries: [{ query: SITE_EXPENSES }] })
  const [deleteSiteExpenses] = useMutation(DELETE_SITE_EXPENSES, { refetchQueries: [{ query: SITE_EXPENSES }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<SiteExpenseRecord | null>(null)

  const tableData: SiteExpenseRecord[] = data?.siteExpenses ?? []
  const nextId = useMemo(() => Math.max(0, ...tableData.map(r => r.id)) + 1, [tableData])

  const rowActions = useMemo(() => [
    {
      label: 'View', icon: <EyeIcon />,
      onClick: (row: SiteExpenseRecord) => { setEditRow(row); setFormMode('view'); setFormOpen(true) },
    },
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: SiteExpenseRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: SiteExpenseRecord) => deleteSiteExpense({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteSiteExpense])

  const bulkActions = useMemo(() => [
    { label: 'Export', icon: <DownloadIcon />, onClick: (rows: SiteExpenseRecord[]) => console.log('export', rows.length, 'rows') },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (rows: SiteExpenseRecord[]) => deleteSiteExpenses({ variables: { ids: rows.map(r => r.id) } }),
      variant: 'destructive' as const,
    },
  ], [deleteSiteExpenses])

  async function handleSave(record: SiteExpenseRecord) {
    const { id, ...input } = record
    if (formMode === 'edit') {
      await updateSiteExpense({ variables: { id, input } })
    } else {
      await createSiteExpense({ variables: { input } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={siteExpensesColumns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        searchable
        dateKey="date"
        defaultPageSize={20}
        exportFileName="site-expenses"
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + Add Expense
          </Button>
        }
      />
      <SiteExpenseForm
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
