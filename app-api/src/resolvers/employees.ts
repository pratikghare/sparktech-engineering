import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, likeSearch, paginate, resolveSiteId } from '../db/helpers'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_EMPLOYEE = `
  SELECT e.id, e.first_name AS firstName, e.last_name AS lastName, e.email, e.phone,
         e.designation, s.name AS siteName, e.status
  FROM employees e
  LEFT JOIN sites s ON s.id = e.site_id
`
const COUNT_EMPLOYEE = `
  SELECT COUNT(*) AS total FROM employees e
  LEFT JOIN sites s ON s.id = e.site_id
`

const EMPLOYEE_SORT_MAP: Record<string, string> = {
  firstName: 'e.first_name',
  lastName: 'e.last_name',
  designation: 'e.designation',
  siteName: 's.name',
  status: 'e.status',
}
const EMPLOYEE_DEFAULT_SORT = 'e.first_name ASC'
const SEARCH_COLUMNS = ['e.first_name', 'e.last_name', 'e.phone', 'e.designation', 'e.email']

interface EmployeeFilterArgs {
  search?: string
}

export function buildEmployeesWhere({ search }: EmployeeFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (search) { const s = likeSearch(SEARCH_COLUMNS, search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllEmployeesForExport(
  args: EmployeeFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildEmployeesWhere(args)
  const orderExpr = args.sortBy && EMPLOYEE_SORT_MAP[args.sortBy]
    ? `${EMPLOYEE_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : EMPLOYEE_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_EMPLOYEE}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows
}

async function nextEmployeeId(): Promise<string> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT MAX(CAST(SUBSTRING(id, 4) AS UNSIGNED)) AS maxNum FROM employees WHERE id LIKE 'EMP%'`,
  )
  const next = (rows[0]?.maxNum ?? 0) + 1
  return `EMP${String(next).padStart(3, '0')}`
}

export const employeesResolvers = {
  Query: {
    async employees(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC' },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildEmployeesWhere({ search })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_EMPLOYEE,
        countSelect: COUNT_EMPLOYEE,
        where, params,
        sortMap: EMPLOYEE_SORT_MAP,
        defaultSort: EMPLOYEE_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items,
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async employeesNextId(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      return nextEmployeeId()
    },
  },

  Mutation: {
    async createEmployee(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const id = await nextEmployeeId()
      const siteId = await resolveSiteId(pool, input.siteName)
      await pool.query<ResultSetHeader>(
        `INSERT INTO employees (id, first_name, last_name, email, phone, designation, site_id, status, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, input.firstName, input.lastName, input.email ?? null, input.phone ?? null,
         input.designation ?? null, siteId, input.status ?? 'ACTIVE', auth.email],
      )
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'Employee', entityId: id, detail: `${input.firstName} ${input.lastName}` })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_EMPLOYEE} WHERE e.id = ?`, [id])
      return rows[0]
    },
    async updateEmployee(_: unknown, { id, input }: { id: string; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const siteId = await resolveSiteId(pool, input.siteName)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE employees SET first_name=?, last_name=?, email=?, phone=?, designation=?, site_id=?, status=?, updated_by=?
         WHERE id=?`,
        [input.firstName, input.lastName, input.email ?? null, input.phone ?? null,
         input.designation ?? null, siteId, input.status ?? 'ACTIVE', auth.email, id],
      )
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'Employee', entityId: id, detail: `${input.firstName} ${input.lastName}` })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_EMPLOYEE} WHERE e.id = ?`, [id])
      return rows[0]
    },
    async deleteEmployee(_: unknown, { id }: { id: string }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      // Soft delete — employees are referenced by users/attendance/leave_requests FKs,
      // and their history (attendance, past leave) should survive a roster removal.
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE employees SET status='DELETED', updated_by=? WHERE id=? AND status != 'DELETED'`,
        [auth.email, id],
      )
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Employee', entityId: id })
      return result.affectedRows > 0
    },
  },
}
