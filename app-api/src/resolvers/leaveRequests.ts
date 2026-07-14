import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, likeSearch, paginate } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_LEAVE = `
  SELECT l.id, l.employee_id AS employeeId, CONCAT(e.first_name, ' ', e.last_name) AS employeeName,
         l.leave_type AS leaveType, l.start_date AS startDate, l.end_date AS endDate, l.days,
         l.reason, l.status, l.approved_by AS approvedBy, l.approved_at AS approvedAt, l.remarks
  FROM leave_requests l
  JOIN employees e ON e.id = l.employee_id
`
const COUNT_LEAVE = `
  SELECT COUNT(*) AS total FROM leave_requests l
  JOIN employees e ON e.id = l.employee_id
`

const LEAVE_SORT_MAP: Record<string, string> = {
  employeeName: 'e.first_name',
  leaveType: 'l.leave_type',
  startDate: 'l.start_date',
  endDate: 'l.end_date',
  days: 'l.days',
  status: 'l.status',
}
const LEAVE_DEFAULT_SORT = 'l.start_date DESC'
const SEARCH_COLUMNS = ['e.first_name', 'e.last_name', 'l.reason']

// One fixed annual policy today — not worth a table until a second policy exists.
const LEAVE_ALLOCATIONS: Record<string, number> = { CASUAL: 12, SICK: 12, PAID: 15 }

function mapRow(r: any) {
  return {
    ...r,
    startDate: fromDbDate(r.startDate),
    endDate: fromDbDate(r.endDate),
    approvedAt: r.approvedAt ? new Date(r.approvedAt).toISOString() : null,
  }
}

interface LeaveFilterArgs {
  search?: string
  status?: string
  dateFrom?: string
  dateTo?: string
}

export function buildLeaveRequestsWhere({ search, status, dateFrom, dateTo }: LeaveFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (status) { where.push('l.status = ?'); params.push(status) }
  if (dateFrom) { where.push('l.start_date >= ?'); params.push(dateFrom) }
  if (dateTo) { where.push('l.end_date <= ?'); params.push(dateTo) }
  if (search) { const s = likeSearch(SEARCH_COLUMNS, search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllLeaveRequestsForExport(
  args: LeaveFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildLeaveRequestsWhere(args)
  const orderExpr = args.sortBy && LEAVE_SORT_MAP[args.sortBy]
    ? `${LEAVE_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : LEAVE_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LEAVE}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows.map(mapRow)
}

async function requirePendingRequest(id: number) {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT status FROM leave_requests WHERE id = ?', [id])
  if (!rows.length) throw new Error('Leave request not found')
  if (rows[0].status !== 'PENDING') throw new Error('Only pending leave requests can be modified')
}

async function requireCancellableRequest(id: number) {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT status FROM leave_requests WHERE id = ?', [id])
  if (!rows.length) throw new Error('Leave request not found')
  if (rows[0].status !== 'PENDING' && rows[0].status !== 'APPROVED') {
    throw new Error('Only pending or approved leave requests can be cancelled')
  }
}

export const leaveRequestsResolvers = {
  Query: {
    async leaveRequests(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir, status, dateFrom, dateTo }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC'; status?: string; dateFrom?: string; dateTo?: string },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildLeaveRequestsWhere({ search, status, dateFrom, dateTo })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_LEAVE,
        countSelect: COUNT_LEAVE,
        where, params,
        sortMap: LEAVE_SORT_MAP,
        defaultSort: LEAVE_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items: items.map(mapRow),
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async leaveBalances(_: unknown, { employeeId }: { employeeId?: string }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const targetId = employeeId ?? auth.employeeId
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT leave_type AS leaveType, COALESCE(SUM(days), 0) AS used
         FROM leave_requests
         WHERE employee_id = ? AND status = 'APPROVED' AND YEAR(start_date) = YEAR(CURDATE())
         GROUP BY leave_type`,
        [targetId],
      )
      const usedByType = new Map(rows.map(r => [r.leaveType, Number(r.used)]))
      return Object.entries(LEAVE_ALLOCATIONS).map(([leaveType, allocated]) => {
        const used = usedByType.get(leaveType) ?? 0
        return { leaveType, allocated, used, remaining: Math.max(0, allocated - used) }
      })
    },
    async pendingLeaveCount(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS total FROM leave_requests WHERE status = 'PENDING'`,
      )
      return rows[0]?.total ?? 0
    },
  },

  Mutation: {
    async createLeaveRequest(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const startDate = toDbDate(input.startDate)
      const endDate = toDbDate(input.endDate)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO leave_requests (employee_id, leave_type, start_date, end_date, days, reason, created_by)
         VALUES (?, ?, ?, ?, DATEDIFF(?, ?) + 1, ?, ?)`,
        [input.employeeId, input.leaveType, startDate, endDate, endDate, startDate, input.reason ?? null, auth.email],
      )
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'LeaveRequest', entityId: result.insertId })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LEAVE} WHERE l.id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateLeaveRequest(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      await requirePendingRequest(id)
      const startDate = toDbDate(input.startDate)
      const endDate = toDbDate(input.endDate)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE leave_requests SET employee_id=?, leave_type=?, start_date=?, end_date=?, days=DATEDIFF(?, ?) + 1, reason=?, updated_by=?
         WHERE id=?`,
        [input.employeeId, input.leaveType, startDate, endDate, endDate, startDate, input.reason ?? null, auth.email, id],
      )
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'LeaveRequest', entityId: id })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LEAVE} WHERE l.id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteLeaveRequest(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        `DELETE FROM leave_requests WHERE id = ? AND status IN ('PENDING', 'CANCELLED')`,
        [id],
      )
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'LeaveRequest', entityId: id })
      return result.affectedRows > 0
    },
    async approveLeaveRequest(_: unknown, { id, remarks }: { id: number; remarks?: string }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      await requirePendingRequest(id)
      await pool.query<ResultSetHeader>(
        `UPDATE leave_requests SET status='APPROVED', approved_by=?, approved_at=NOW(), remarks=?, updated_by=? WHERE id=?`,
        [auth.email, remarks ?? null, auth.email, id],
      )
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'LeaveRequest', entityId: id, detail: 'Approved' })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LEAVE} WHERE l.id = ?`, [id])
      return mapRow(rows[0])
    },
    async rejectLeaveRequest(_: unknown, { id, remarks }: { id: number; remarks?: string }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      await requirePendingRequest(id)
      await pool.query<ResultSetHeader>(
        `UPDATE leave_requests SET status='REJECTED', approved_by=?, approved_at=NOW(), remarks=?, updated_by=? WHERE id=?`,
        [auth.email, remarks ?? null, auth.email, id],
      )
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'LeaveRequest', entityId: id, detail: 'Rejected' })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LEAVE} WHERE l.id = ?`, [id])
      return mapRow(rows[0])
    },
    async cancelLeaveRequest(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      await requireCancellableRequest(id)
      await pool.query<ResultSetHeader>(
        `UPDATE leave_requests SET status='CANCELLED', updated_by=? WHERE id=?`,
        [auth.email, id],
      )
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'LeaveRequest', entityId: id, detail: 'Cancelled' })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LEAVE} WHERE l.id = ?`, [id])
      return mapRow(rows[0])
    },
  },
}
