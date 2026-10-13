import { useMemo, useState } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { gstRatesColumns, type GstRateRecord } from '@/config/columns/gstRatesColumns'
import { GstRateForm } from '@/components/forms/gstRateForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import { GST_RATES, GST_RATES_NEXT_ID, CREATE_GST_RATE, UPDATE_GST_RATE, DELETE_GST_RATE } from '@/graphql/documents'

export default function Gst() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ gstRates: { items: GstRateRecord[]; pageInfo: PageInfo } }>(GST_RATES, { variables, notifyOnNetworkStatusChange: true })
  const { data: nextIdData } = useQuery<{ gstRatesNextId: number }>(GST_RATES_NEXT_ID)

  const [createGstRate] = useMutation(CREATE_GST_RATE, { refetchQueries: [{ query: GST_RATES, variables }] })
  const [updateGstRate] = useMutation(UPDATE_GST_RATE, { refetchQueries: [{ query: GST_RATES, variables }] })
  const [deleteGstRate] = useMutation(DELETE_GST_RATE, { refetchQueries: [{ query: GST_RATES, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editRow, setEditRow] = useState<GstRateRecord | null>(null)

  const tableData: GstRateRecord[] = data?.gstRates.items ?? []
  const pageInfo = data?.gstRates.pageInfo
  const nextId = nextIdData?.gstRatesNextId ?? 1

  const rowActions = useMemo(() => [
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: GstRateRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: GstRateRecord) => deleteGstRate({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteGstRate])

  async function handleSave(record: GstRateRecord) {
    const { id, ...input } = record
    if (formMode === 'edit') {
      await updateGstRate({ variables: { id, input } })
    } else {
      await createGstRate({ variables: { input } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={gstRatesColumns}
        rowActions={rowActions}
        searchable
        pageInfo={pageInfo}
        {...tableProps}
        exportEndpoint="/gst-rates"
        exportParams={{ search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir }}
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + New GST Rate
          </Button>
        }
      />
      <GstRateForm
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
