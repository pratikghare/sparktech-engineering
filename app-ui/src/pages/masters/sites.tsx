import { useMemo, useState } from 'react'
import { PencilIcon, Trash2Icon, DownloadIcon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable } from '@/components/dataTable'
import { sitesColumns, type SiteRecord } from '@/config/columns/sitesColumns'
import { SiteForm } from '@/components/forms/siteForm'
import { Button } from '@/components/ui/button'
import { SITES, CREATE_SITE, UPDATE_SITE, DELETE_SITE } from '@/graphql/documents'

export default function Sites() {
  const { data, loading } = useQuery<{ sites: SiteRecord[] }>(SITES)
  const [createSite] = useMutation(CREATE_SITE, { refetchQueries: [{ query: SITES }] })
  const [updateSite] = useMutation(UPDATE_SITE, { refetchQueries: [{ query: SITES }] })
  const [deleteSite] = useMutation(DELETE_SITE, { refetchQueries: [{ query: SITES }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editRow, setEditRow] = useState<SiteRecord | null>(null)

  const tableData: SiteRecord[] = data?.sites ?? []
  const nextId = useMemo(() => Math.max(0, ...tableData.map(r => r.id)) + 1, [tableData])

  const rowActions = useMemo(() => [
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: SiteRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: (row: SiteRecord) => deleteSite({ variables: { id: row.id } }),
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteSite])

  const bulkActions = useMemo(() => [
    { label: 'Export', icon: <DownloadIcon />, onClick: (rows: SiteRecord[]) => console.log('export', rows.length) },
  ], [])

  async function handleSave(record: SiteRecord) {
    const { id, ...input } = record
    if (formMode === 'edit') {
      await updateSite({ variables: { id, input } })
    } else {
      await createSite({ variables: { input } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={sitesColumns}
        rowActions={rowActions}
        bulkActions={bulkActions}
        searchable
        defaultPageSize={20}
        exportFileName="sites"
        isLoading={loading}
        toolbar={
          <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
            + New Site
          </Button>
        }
      />
      <SiteForm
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
