import { useMemo, useState } from 'react'
import { EyeIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useQuery, useMutation } from '@apollo/client/react'
import { DataTable, type PageInfo } from '@/components/dataTable'
import { usersColumns, type UserRecord } from '@/config/columns/usersColumns'
import { type RoleRecord } from '@/config/columns/rolesColumns'
import { UserForm } from '@/components/forms/userForm'
import { Button } from '@/components/ui/button'
import { useServerTable } from '@/hooks/useServerTable'
import {
  USERS, ROLES,
  CREATE_USER, UPDATE_USER, DELETE_USER,
} from '@/graphql/documents'

export default function Users() {
  const { variables, tableProps } = useServerTable({ defaultPageSize: 20 })
  const { data, loading } = useQuery<{ users: { items: UserRecord[]; pageInfo: PageInfo } }>(USERS, { variables, notifyOnNetworkStatusChange: true })
  const { data: rolesData } = useQuery<{ roles: { items: RoleRecord[] } }>(ROLES, { variables: { pageSize: 50, sortBy: 'name', sortDir: 'ASC' } })

  const [createUser] = useMutation(CREATE_USER, { refetchQueries: [{ query: USERS, variables }] })
  const [updateUser] = useMutation(UPDATE_USER, { refetchQueries: [{ query: USERS, variables }] })
  const [deleteUser] = useMutation(DELETE_USER, { refetchQueries: [{ query: USERS, variables }] })

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit' | 'view'>('add')
  const [editRow, setEditRow] = useState<UserRecord | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const tableData: UserRecord[] = data?.users.items ?? []
  const pageInfo = data?.users.pageInfo
  const roles = (rolesData?.roles.items ?? []).map(r => ({ id: r.id, name: r.name }))

  const rowActions = useMemo(() => [
    {
      label: 'View', icon: <EyeIcon />,
      onClick: (row: UserRecord) => { setEditRow(row); setFormMode('view'); setFormOpen(true) },
    },
    {
      label: 'Edit', icon: <PencilIcon />,
      onClick: (row: UserRecord) => { setEditRow(row); setFormMode('edit'); setFormOpen(true) },
    },
    {
      label: 'Deactivate', icon: <Trash2Icon />,
      onClick: async (row: UserRecord) => {
        setDeleteError(null)
        try {
          await deleteUser({ variables: { email: row.email } })
        } catch (err: any) {
          setDeleteError(err?.message?.replace(/^GraphQL error:\s*/, '') ?? 'Failed to deactivate user')
        }
      },
      variant: 'destructive' as const, separator: true,
    },
  ], [deleteUser])

  async function handleSave(fields: {
    firstName: string; lastName: string; email: string; phone: string; designation: string
    roleId: number; status: string; password: string
  }) {
    if (formMode === 'edit' && editRow) {
      await updateUser({
        variables: {
          email: editRow.email,
          input: {
            firstName: fields.firstName, lastName: fields.lastName,
            phone: fields.phone || null, designation: fields.designation || null,
            roleId: fields.roleId, status: fields.status,
          },
        },
      })
    } else {
      await createUser({
        variables: {
          input: {
            firstName: fields.firstName, lastName: fields.lastName, email: fields.email,
            phone: fields.phone || null, designation: fields.designation || null,
            roleId: fields.roleId, password: fields.password,
          },
        },
      })
    }
  }

  return (
    <>
      <DataTable
        data={tableData}
        columns={usersColumns}
        rowActions={rowActions}
        searchable
        pageInfo={pageInfo}
        {...tableProps}
        isLoading={loading}
        toolbar={
          <>
            {deleteError && <span className="text-xs text-destructive mr-2">{deleteError}</span>}
            <Button onClick={() => { setFormMode('add'); setEditRow(null); setFormOpen(true) }}>
              + New User
            </Button>
          </>
        }
      />
      <UserForm
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        initialData={editRow}
        roles={roles}
        onSave={handleSave}
      />
    </>
  )
}
