import { useMemo, useState } from 'react'
import { PencilIcon, Trash2Icon, DownloadIcon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable } from '@/components/dataTable'
import { partiesColumns, type PartyRecord } from '@/config/columns/partiesColumns'
import { PartyForm } from '@/components/forms/partyForm'
import { Button } from '@/components/ui/button'
import { PARTIES, CREATE_PARTY, UPDATE_PARTY, DELETE_PARTY } from '@/graphql/documents'

export default function Parties() {
  const { data, loading } = useQuery<{ parties: PartyRecord[] }>(PARTIES)
  const [createParty] = useMutation(CREATE_PARTY, { refetchQueries: [{ query: PARTIES }] })
  const [updateParty] = useMutation(UPDATE_PARTY, { refetchQueries: [{ query: PARTIES }] })
  const [deleteParty] = useMutation(DELETE_PARTY, { refetchQueries: [{ query: PARTIES }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editRow, setEditRow] = useState<PartyRecord | null>(null)

  const tableData: PartyRecord[] = data?.parties ?? []
  const nextId = useMemo(() => Math.max(0, ...tableData.map(r => r.id)) + 1, [tableData])

  const rowActions = useMemo(() => [
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: PartyRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: PartyRecord) => deleteParty({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteParty])

  const bulkActions = useMemo(() => [
    { label: 'Export', icon: <DownloadIcon />, onClick: (rows: PartyRecord[]) => console.log('export', rows.length) },
  ], [])

  async function handleSave(record: PartyRecord) {
    const { id, ...input } = record
    if (formMode === 'edit') {
      await updateParty({ variables: { id, input } })
    } else {
      await createParty({ variables: { input } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={partiesColumns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        searchable
        defaultPageSize={20}
        exportFileName="parties"
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + New Party
          </Button>
        }
      />
      <PartyForm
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
