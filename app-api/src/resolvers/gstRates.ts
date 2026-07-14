import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, likeSearch, paginate } from '../db/helpers'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_GST_RATE = `
  SELECT id, rate, type, cgst_rate AS cgstRate, sgst_rate AS sgstRate, igst_rate AS igstRate
  FROM gst_rates
`
const COUNT_GST_RATE = 'SELECT COUNT(*) AS total FROM gst_rates'

const GST_RATE_SORT_MAP: Record<string, string> = {
  rate: 'rate',
  type: 'type',
  cgstRate: 'cgst_rate',
  sgstRate: 'sgst_rate',
  igstRate: 'igst_rate',
}
const GST_RATE_DEFAULT_SORT = 'rate ASC'

interface GstRateFilterArgs {
  search?: string
}

export function buildGstRatesWhere({ search }: GstRateFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (search) { const s = likeSearch(['type'], search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllGstRatesForExport(
  args: GstRateFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildGstRatesWhere(args)
  const orderExpr = args.sortBy && GST_RATE_SORT_MAP[args.sortBy]
    ? `${GST_RATE_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : GST_RATE_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_GST_RATE}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows
}

export const gstRatesResolvers = {
  Query: {
    async gstRates(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC' },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildGstRatesWhere({ search })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_GST_RATE,
        countSelect: COUNT_GST_RATE,
        where, params,
        sortMap: GST_RATE_SORT_MAP,
        defaultSort: GST_RATE_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items,
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async gstRatesNextId(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM gst_rates')
      return rows[0].nextId
    },
  },

  Mutation: {
    async createGstRate(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        'INSERT INTO gst_rates (rate, type, cgst_rate, sgst_rate, igst_rate) VALUES (?, ?, ?, ?, ?)',
        [input.rate, input.type, input.cgstRate ?? null, input.sgstRate ?? null, input.igstRate ?? null],
      )
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'GstRate', entityId: result.insertId, detail: `${input.rate}% ${input.type}` })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_GST_RATE} WHERE id = ?`, [result.insertId])
      return rows[0]
    },
    async updateGstRate(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        'UPDATE gst_rates SET rate=?, type=?, cgst_rate=?, sgst_rate=?, igst_rate=? WHERE id=?',
        [input.rate, input.type, input.cgstRate ?? null, input.sgstRate ?? null, input.igstRate ?? null, id],
      )
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'GstRate', entityId: id, detail: `${input.rate}% ${input.type}` })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_GST_RATE} WHERE id = ?`, [id])
      return rows[0]
    },
    async deleteGstRate(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM gst_rates WHERE id = ?', [id])
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'GstRate', entityId: id })
      return result.affectedRows > 0
    },
  },
}
