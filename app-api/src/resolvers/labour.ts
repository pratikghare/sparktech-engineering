import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, likeSearch, paginate } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_LABOUR = `
  SELECT id, pay_date AS date, labour, no_of_labour AS noOfLabour, work,
         rate_per_day AS ratePerDay, payment, site_name AS siteName
  FROM labour_payments
`
const COUNT_LABOUR = 'SELECT COUNT(*) AS total FROM labour_payments'

function mapRow(r: any) {
  return { ...r, date: fromDbDate(r.date) }
}

const SEARCH_COLUMNS = ['labour', 'work', 'site_name']

const LABOUR_SORT_MAP: Record<string, string> = {
  date: 'pay_date',
  labour: 'labour',
  noOfLabour: 'no_of_labour',
  work: 'work',
  ratePerDay: 'rate_per_day',
  payment: 'payment',
  siteName: 'site_name',
}
const LABOUR_DEFAULT_SORT = 'pay_date DESC'

interface LabourFilterArgs {
  search?: string
  siteName?: string
  dateFrom?: string
  dateTo?: string
}

export function buildLabourWhere({ search, siteName, dateFrom, dateTo }: LabourFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (siteName) { where.push('site_name = ?'); params.push(siteName) }
  if (dateFrom) { where.push('pay_date >= ?'); params.push(dateFrom) }
  if (dateTo) { where.push('pay_date <= ?'); params.push(dateTo) }
  if (search) { const s = likeSearch(SEARCH_COLUMNS, search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllLabourForExport(
  args: LabourFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildLabourWhere(args)
  const orderExpr = args.sortBy && LABOUR_SORT_MAP[args.sortBy]
    ? `${LABOUR_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : LABOUR_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LABOUR}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows.map(mapRow)
}

export const labourResolvers = {
  Query: {
    async labourPayments(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir, siteName, dateFrom, dateTo }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC'; siteName?: string; dateFrom?: string; dateTo?: string },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildLabourWhere({ search, siteName, dateFrom, dateTo })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_LABOUR,
        countSelect: COUNT_LABOUR,
        where, params,
        sortMap: LABOUR_SORT_MAP,
        defaultSort: LABOUR_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items: items.map(mapRow),
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async labourNextId(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM labour_payments')
      return rows[0].nextId
    },
    async labourPayment(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LABOUR} WHERE id = ?`, [id])
      return rows[0] ? mapRow(rows[0]) : null
    },
  },

  Mutation: {
    async createLabour(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO labour_payments (pay_date, labour, no_of_labour, work, rate_per_day, payment, site_name)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [toDbDate(input.date), input.labour, input.noOfLabour ?? null, input.work ?? null,
         input.ratePerDay ?? null, input.payment ?? null, input.siteName ?? null],
      )
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'Labour', entityId: result.insertId })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LABOUR} WHERE id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateLabour(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE labour_payments SET pay_date=?, labour=?, no_of_labour=?, work=?, rate_per_day=?, payment=?, site_name=?
         WHERE id=?`,
        [toDbDate(input.date), input.labour, input.noOfLabour ?? null, input.work ?? null,
         input.ratePerDay ?? null, input.payment ?? null, input.siteName ?? null, id],
      )
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'Labour', entityId: id })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LABOUR} WHERE id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteLabour(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM labour_payments WHERE id = ?', [id])
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Labour', entityId: id })
      return result.affectedRows > 0
    },
    async deleteLabours(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM labour_payments WHERE id IN (?)', [ids])
      await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Labour', detail: `${ids.length} records: ${ids.join(', ')}` })
      return true
    },
  },
}
