import bcrypt from 'bcryptjs'
import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, likeSearch, paginate } from '../db/helpers'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_USER = `
  SELECT u.email, u.employee_id AS employeeId, u.role_id AS roleId, u.status, u.last_login AS lastLogin,
         e.first_name AS firstName, e.last_name AS lastName, e.phone, e.designation,
         r.name AS roleName
  FROM users u
  JOIN employees e ON e.id = u.employee_id
  JOIN roles r ON r.id = u.role_id
`
const COUNT_USER = `
  SELECT COUNT(*) AS total FROM users u
  JOIN employees e ON e.id = u.employee_id
  JOIN roles r ON r.id = u.role_id
`

const USER_SORT_MAP: Record<string, string> = {
  firstName: 'e.first_name',
  lastName: 'e.last_name',
  email: 'u.email',
  roleName: 'r.name',
  status: 'u.status',
  lastLogin: 'u.last_login',
}
const USER_DEFAULT_SORT = 'e.first_name ASC'

function mapRow(r: any) {
  return { ...r, lastLogin: r.lastLogin ? new Date(r.lastLogin).toISOString() : null }
}

async function nextEmployeeId(): Promise<string> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT MAX(CAST(SUBSTRING(id, 4) AS UNSIGNED)) AS maxNum FROM employees WHERE id LIKE 'EMP%'`,
  )
  const next = (rows[0]?.maxNum ?? 0) + 1
  return `EMP${String(next).padStart(3, '0')}`
}

export const usersResolvers = {
  Query: {
    async users(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC' },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const where: string[] = []
      const params: unknown[] = []
      if (search) {
        const s = likeSearch(['e.first_name', 'e.last_name', 'u.email'], search)
        where.push(s.clause); params.push(...s.params)
      }
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_USER,
        countSelect: COUNT_USER,
        where, params,
        sortMap: USER_SORT_MAP,
        defaultSort: USER_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items: items.map(mapRow),
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
  },

  Mutation: {
    async createUser(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)

      const [existing] = await pool.query<RowDataPacket[]>('SELECT email FROM users WHERE email = ?', [input.email])
      if (existing.length) throw new Error('A user with this email already exists')

      const employeeId = await nextEmployeeId()
      const passwordHash = await bcrypt.hash(input.password, 10)

      const conn = await pool.getConnection()
      try {
        await conn.beginTransaction()
        await conn.query(
          'INSERT INTO employees (id, first_name, last_name, email, phone, designation, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [employeeId, input.firstName, input.lastName, input.email, input.phone ?? null, input.designation ?? null, auth.email],
        )
        await conn.query(
          'INSERT INTO users (email, password_hash, employee_id, role_id, created_by) VALUES (?, ?, ?, ?, ?)',
          [input.email, passwordHash, employeeId, input.roleId, auth.email],
        )
        await conn.commit()
      } catch (err) {
        await conn.rollback()
        throw err
      } finally {
        conn.release()
      }

      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'User', entityId: input.email, detail: `${input.firstName} ${input.lastName}` })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_USER} WHERE u.email = ?`, [input.email])
      return mapRow(rows[0])
    },
    async updateUser(_: unknown, { email, input }: { email: string; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [empResult] = await pool.query<ResultSetHeader>(
        `UPDATE employees e JOIN users u ON u.employee_id = e.id
         SET e.first_name=?, e.last_name=?, e.phone=?, e.designation=?, e.updated_by=?
         WHERE u.email=?`,
        [input.firstName, input.lastName, input.phone ?? null, input.designation ?? null, auth.email, email],
      )
      if (empResult.affectedRows === 0) return null
      await pool.query<ResultSetHeader>(
        'UPDATE users SET role_id=?, status=?, updated_by=? WHERE email=?',
        [input.roleId, input.status, auth.email, email],
      )
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'User', entityId: email, detail: `${input.firstName} ${input.lastName}` })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_USER} WHERE u.email = ?`, [email])
      return mapRow(rows[0])
    },
    async deleteUser(_: unknown, { email }: { email: string }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      // Soft delete — audit_logs.email has an FK to users(email), and account history should
      // survive a deactivation, so this sets status rather than issuing a hard DELETE.
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE users SET status='DELETED', updated_by=? WHERE email=? AND status != 'DELETED'`,
        [auth.email, email],
      )
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'User', entityId: email })
      return result.affectedRows > 0
    },
  },
}
