import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, KeyRoundIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { rolesColumns, type RoleRecord, type Permission } from '@/config/columns/rolesColumns'
import { RoleForm } from '@/components/forms/roleForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import {
  ROLES, ALL_PERMISSIONS,
  CREATE_ROLE, UPDATE_ROLE, DELETE_ROLE, SET_ROLE_PERMISSIONS,
} from '@/graphql/documents'

export default function Roles() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ roles: { items: RoleRecord[]; pageInfo: PageInfo } }>(ROLES, { variables, notifyOnNetworkStatusChange: true })
  const { data: permsData } = useQuery<{ allPermissions: Permission[] }>(ALL_PERMISSIONS)

  const [createRole] = useMutation<{ createRole: RoleRecord }>(CREATE_ROLE, { refetchQueries: [{ query: ROLES, variables }] })
  const [updateRole] = useMutation<{ updateRole: RoleRecord }>(UPDATE_ROLE, { refetchQueries: [{ query: ROLES, variables }] })
  const [deleteRole] = useMutation(DELETE_ROLE, { refetchQueries: [{ query: ROLES, variables }] })
  const [setRolePermissions] = useMutation(SET_ROLE_PERMISSIONS, { refetchQueries: [{ query: ROLES, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<RoleRecord | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const tableData: RoleRecord[] = data?.roles.items ?? []
  const pageInfo = data?.roles.pageInfo
  const allPermissions = permsData?.allPermissions ?? []

  const rowActions = useMemo(() => [
    {
      label: 'View', icon: <EyeIcon />,
      onClick: (row: RoleRecord) => { setEditRow(row); setFormMode('view'); setFormOpen(true) },
    },
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: RoleRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Delete', icon: <Trash2Icon />,
      onClick: async (row: RoleRecord) => {
        setDeleteError(null)
        try {
          await deleteRole({ variables: { id: row.id } })
        } catch (err: any) {
          setDeleteError(err?.message?.replace(/^GraphQL error:\s*/, '') ?? 'Failed to delete role')
        }
      },
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteRole])

  async function handleSave(fields: { name: string; description: string; status: string; codes: string[] }) {
    let roleId: number
    if (formMode === 'edit' && editRow) {
      const res = await updateRole({ variables: { id: editRow.id, input: { name: fields.name, description: fields.description || null, status: fields.status } } })
      roleId = res.data!.updateRole.id
    } else {
      const res = await createRole({ variables: { input: { name: fields.name, description: fields.description || null, status: fields.status } } })
      roleId = res.data!.createRole.id
    }
    const isFullAccess = formMode === 'edit' && editRow?.permissions.some(p => p.code === '*')
    if (!isFullAccess) {
      await setRolePermissions({ variables: { roleId, codes: fields.codes } })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={rolesColumns}
        rowActions={rowActions}
        searchable
        pageInfo={pageInfo}
        {...tableProps}
        isLoading={loading}
        toolbar={
          <>
            {deleteError && <span className="text-xs text-destructive mr-2">{deleteError}</span>}
            <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
              <KeyRoundIcon />
              + New Role
            </Button>
          </>
        }
      />
      <RoleForm
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        initialData={editRow}
        allPermissions={allPermissions}
        onSave={handleSave}
      />
    </>
  )
}
