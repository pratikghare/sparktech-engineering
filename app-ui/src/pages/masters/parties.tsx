import { useMemo, useState } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { partiesColumns, type PartyRecord } from '@/config/columns/partiesColumns'
import { PartyForm } from '@/components/forms/partyForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import { PARTIES, PARTIES_NEXT_ID, CREATE_PARTY, UPDATE_PARTY, DELETE_PARTY } from '@/graphql/documents'

export default function Parties() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ parties: { items: PartyRecord[]; pageInfo: PageInfo } }>(PARTIES, { variables, notifyOnNetworkStatusChange: true })
  const { data: nextIdData } = useQuery<{ partiesNextId: number }>(PARTIES_NEXT_ID)

  const [createParty] = useMutation(CREATE_PARTY, { refetchQueries: [{ query: PARTIES, variables }] })
  const [updateParty] = useMutation(UPDATE_PARTY, { refetchQueries: [{ query: PARTIES, variables }] })
  const [deleteParty] = useMutation(DELETE_PARTY, { refetchQueries: [{ query: PARTIES, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editRow, setEditRow] = useState<PartyRecord | null>(null)

  const tableData: PartyRecord[] = data?.parties.items ?? []
  const pageInfo = data?.parties.pageInfo
  const nextId = nextIdData?.partiesNextId ?? 1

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
        searchable
        pageInfo={pageInfo}
        {...tableProps}
        exportEndpoint="/parties"
        exportParams={{ search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir }}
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
