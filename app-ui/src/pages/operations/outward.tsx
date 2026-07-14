import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon, PrinterIcon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { outwardChallanColumns, type OutwardChallanRecord } from '@/config/columns/outwardChallanColumns'
import { OutwardChallanForm } from '@/components/forms/outwardChallanForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import { OUTWARD_CHALLANS, OUTWARD_NEXT_CHALLAN_NO, CREATE_OUTWARD_CHALLAN, UPDATE_OUTWARD_CHALLAN, DELETE_OUTWARD_CHALLAN, DELETE_OUTWARD_CHALLANS } from '@/graphql/documents'

export default function Outward() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ outwardChallans: { items: OutwardChallanRecord[]; pageInfo: PageInfo } }>(OUTWARD_CHALLANS, { variables, notifyOnNetworkStatusChange: true })
  const { data: nextChallanData } = useQuery<{ outwardNextChallanNo: number }>(OUTWARD_NEXT_CHALLAN_NO)

  const [createOutwardChallan] = useMutation(CREATE_OUTWARD_CHALLAN, { refetchQueries: [{ query: OUTWARD_CHALLANS, variables }] })
  const [updateOutwardChallan] = useMutation(UPDATE_OUTWARD_CHALLAN, { refetchQueries: [{ query: OUTWARD_CHALLANS, variables }] })
  const [deleteOutwardChallan] = useMutation(DELETE_OUTWARD_CHALLAN, { refetchQueries: [{ query: OUTWARD_CHALLANS, variables }] })
  const [deleteOutwardChallans] = useMutation(DELETE_OUTWARD_CHALLANS, { refetchQueries: [{ query: OUTWARD_CHALLANS, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<OutwardChallanRecord | null>(null)

  const tableData: OutwardChallanRecord[] = data?.outwardChallans.items ?? []
  const pageInfo = data?.outwardChallans.pageInfo
  // id itself is DB auto_increment and stripped before the create mutation below —
  // this placeholder only satisfies the form's local record shape.
  const nextId = 0
  const nextChallanNo = nextChallanData?.outwardNextChallanNo ?? 1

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
        pageInfo={pageInfo}
        {...tableProps}
        exportEndpoint="/outward-challans"
        exportParams={{
          search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir,
          dateFrom: variables.dateFrom, dateTo: variables.dateTo,
        }}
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
