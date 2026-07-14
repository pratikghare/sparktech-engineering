import { useMemo, useState } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable } from '@/components/dataTable'
import { gstRatesColumns, type GstRateRecord } from '@/config/columns/gstRatesColumns'
import { GstRateForm } from '@/components/forms/gstRateForm'
import { Button } from '@/components/ui/button'
import { GST_RATES, CREATE_GST_RATE, UPDATE_GST_RATE, DELETE_GST_RATE } from '@/graphql/documents'

export default function Gst() {
  const { data, loading } = useQuery<{ gstRates: GstRateRecord[] }>(GST_RATES)
  const [createGstRate] = useMutation(CREATE_GST_RATE, { refetchQueries: [{ query: GST_RATES }] })
  const [updateGstRate] = useMutation(UPDATE_GST_RATE, { refetchQueries: [{ query: GST_RATES }] })
  const [deleteGstRate] = useMutation(DELETE_GST_RATE, { refetchQueries: [{ query: GST_RATES }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editRow, setEditRow] = useState<GstRateRecord | null>(null)

  const tableData: GstRateRecord[] = data?.gstRates ?? []
  const nextId = useMemo(() => Math.max(0, ...tableData.map(r => r.id)) + 1, [tableData])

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
        defaultPageSize={20}
        exportFileName="gst-rates"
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
