import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, likeSearch, paginate } from '../db/helpers'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_ROLE = `
  SELECT r.id, r.name, r.description, r.status,
         (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS userCount
  FROM roles r
`
const COUNT_ROLE = 'SELECT COUNT(*) AS total FROM roles r'

const ROLE_SORT_MAP: Record<string, string> = {
  name: 'r.name',
  status: 'r.status',
  userCount: 'userCount',
}
const ROLE_DEFAULT_SORT = 'r.name ASC'

async function attachPermissions(roles: RowDataPacket[]) {
  if (!roles.length) return roles.map(r => ({ ...r, permissions: [] }))
  const ids = roles.map(r => r.id)
  const [permRows] = await pool.query<RowDataPacket[]>(
    'SELECT role_id AS roleId, permission_code AS code, permission_name AS name FROM permissions WHERE role_id IN (?)',
    [ids],
  )
  const byRole = new Map<number, { code: string; name: string }[]>()
  for (const p of permRows) {
    if (!byRole.has(p.roleId)) byRole.set(p.roleId, [])
    byRole.get(p.roleId)!.push({ code: p.code, name: p.name })
  }
  return roles.map(r => ({ ...r, permissions: byRole.get(r.id) ?? [] }))
}

export const rolesResolvers = {
  Query: {
    async roles(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC' },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const where: string[] = []
      const params: unknown[] = []
      if (search) { const s = likeSearch(['r.name', 'r.description'], search); where.push(s.clause); params.push(...s.params) }
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_ROLE,
        countSelect: COUNT_ROLE,
        where, params,
        sortMap: ROLE_SORT_MAP,
        defaultSort: ROLE_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items: await attachPermissions(items),
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async rolesNextId(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM roles')
      return rows[0].nextId
    },
    async allPermissions(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT DISTINCT permission_code AS code, permission_name AS name FROM permissions
         WHERE permission_code != '*' ORDER BY permission_code`,
      )
      return rows
    },
  },

  Mutation: {
    async createRole(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        'INSERT INTO roles (name, description, status) VALUES (?, ?, ?)',
        [input.name, input.description ?? null, input.status ?? 'ACTIVE'],
      )
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'Role', entityId: result.insertId, detail: input.name })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ROLE} WHERE r.id = ?`, [result.insertId])
      return (await attachPermissions(rows))[0]
    },
    async updateRole(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        'UPDATE roles SET name=?, description=?, status=? WHERE id=?',
        [input.name, input.description ?? null, input.status ?? 'ACTIVE', id],
      )
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'Role', entityId: id, detail: input.name })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ROLE} WHERE r.id = ?`, [id])
      return (await attachPermissions(rows))[0]
    },
    async deleteRole(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      try {
        const [result] = await pool.query<ResultSetHeader>('DELETE FROM roles WHERE id = ?', [id])
        if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Role', entityId: id })
        return result.affectedRows > 0
      } catch (err: any) {
        if (err?.code === 'ER_ROW_IS_REFERENCED_2' || err?.code === 'ER_ROW_IS_REFERENCED') {
          throw new Error('Cannot delete a role that still has users assigned to it')
        }
        throw err
      }
    },
    async setRolePermissions(_: unknown, { roleId, codes }: { roleId: number; codes: string[] }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [catalogRows] = await pool.query<RowDataPacket[]>(
        'SELECT DISTINCT permission_code AS code, permission_name AS name FROM permissions',
      )
      const catalog = new Map(catalogRows.map(r => [r.code, r.name]))

      await pool.query('DELETE FROM permissions WHERE role_id = ?', [roleId])
      const uniqueCodes = [...new Set(codes)].filter(c => catalog.has(c))
      if (uniqueCodes.length) {
        const values = uniqueCodes.map(code => [roleId, code, catalog.get(code)])
        await pool.query('INSERT INTO permissions (role_id, permission_code, permission_name) VALUES ?', [values])
      }
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'Role', entityId: roleId, detail: `permissions: ${uniqueCodes.length} set` })

      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ROLE} WHERE r.id = ?`, [roleId])
      const withPerms = await attachPermissions(rows)
      if (!withPerms[0]) throw new Error('Role not found')
      return withPerms[0]
    },
  },
}
