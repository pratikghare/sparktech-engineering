import { useMemo, useState } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { sitesColumns, type SiteRecord } from '@/config/columns/sitesColumns'
import { SiteForm } from '@/components/forms/siteForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import { SITES, SITES_NEXT_ID, CREATE_SITE, UPDATE_SITE, DELETE_SITE } from '@/graphql/documents'

export default function Sites() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ sites: { items: SiteRecord[]; pageInfo: PageInfo } }>(SITES, { variables, notifyOnNetworkStatusChange: true })
  const { data: nextIdData } = useQuery<{ sitesNextId: number }>(SITES_NEXT_ID)

  const [createSite] = useMutation(CREATE_SITE, { refetchQueries: [{ query: SITES, variables }] })
  const [updateSite] = useMutation(UPDATE_SITE, { refetchQueries: [{ query: SITES, variables }] })
  const [deleteSite] = useMutation(DELETE_SITE, { refetchQueries: [{ query: SITES, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editRow, setEditRow] = useState<SiteRecord | null>(null)

  const tableData: SiteRecord[] = data?.sites.items ?? []
  const pageInfo = data?.sites.pageInfo
  const nextId = nextIdData?.sitesNextId ?? 1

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
        searchable
        pageInfo={pageInfo}
        {...tableProps}
        exportEndpoint="/sites"
        exportParams={{ search: variables.search, sortBy: variables.sortBy, sortDir: variables.sortDir }}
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
