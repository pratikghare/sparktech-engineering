import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, likeSearch, paginate } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_ATTENDANCE = `
  SELECT a.id, a.employee_id AS employeeId, CONCAT(e.first_name, ' ', e.last_name) AS employeeName,
         a.attendance_date AS date, a.status, a.remarks
  FROM attendance a
  JOIN employees e ON e.id = a.employee_id
`
const COUNT_ATTENDANCE = `
  SELECT COUNT(*) AS total FROM attendance a
  JOIN employees e ON e.id = a.employee_id
`

const ATTENDANCE_SORT_MAP: Record<string, string> = {
  date: 'a.attendance_date',
  employeeName: 'e.first_name',
  status: 'a.status',
}
const ATTENDANCE_DEFAULT_SORT = 'a.attendance_date DESC'
const SEARCH_COLUMNS = ['e.first_name', 'e.last_name', 'a.remarks']

function mapRow(r: any) {
  return { ...r, date: fromDbDate(r.date) }
}

interface AttendanceFilterArgs {
  search?: string
  dateFrom?: string
  dateTo?: string
}

export function buildAttendanceWhere({ search, dateFrom, dateTo }: AttendanceFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (dateFrom) { where.push('a.attendance_date >= ?'); params.push(dateFrom) }
  if (dateTo) { where.push('a.attendance_date <= ?'); params.push(dateTo) }
  if (search) { const s = likeSearch(SEARCH_COLUMNS, search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllAttendanceForExport(
  args: AttendanceFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildAttendanceWhere(args)
  const orderExpr = args.sortBy && ATTENDANCE_SORT_MAP[args.sortBy]
    ? `${ATTENDANCE_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : ATTENDANCE_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ATTENDANCE}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows.map(mapRow)
}

export const attendanceResolvers = {
  Query: {
    async attendance(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir, dateFrom, dateTo }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC'; dateFrom?: string; dateTo?: string },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildAttendanceWhere({ search, dateFrom, dateTo })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_ATTENDANCE,
        countSelect: COUNT_ATTENDANCE,
        where, params,
        sortMap: ATTENDANCE_SORT_MAP,
        defaultSort: ATTENDANCE_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items: items.map(mapRow),
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
  },

  Mutation: {
    async createAttendance(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO attendance (employee_id, attendance_date, status, remarks) VALUES (?, ?, ?, ?)`,
        [input.employeeId, toDbDate(input.date), input.status, input.remarks ?? null],
      )
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'Attendance', entityId: result.insertId })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ATTENDANCE} WHERE a.id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateAttendance(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE attendance SET employee_id=?, attendance_date=?, status=?, remarks=? WHERE id=?`,
        [input.employeeId, toDbDate(input.date), input.status, input.remarks ?? null, id],
      )
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'Attendance', entityId: id })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ATTENDANCE} WHERE a.id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteAttendance(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM attendance WHERE id = ?', [id])
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Attendance', entityId: id })
      return result.affectedRows > 0
    },
    async deleteAttendances(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM attendance WHERE id IN (?)', [ids])
      await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Attendance', detail: `${ids.length} records: ${ids.join(', ')}` })
      return true
    },
  },
}
