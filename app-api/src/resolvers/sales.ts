import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, resolvePartyId, resolveGstRateId, likeSearch, paginate } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_SALE = `
  SELECT s.id, s.bill_no AS billNo, s.bill_date AS date, s.party_name AS partyName,
         s.gstin, s.hsn_sac AS hsnSac, s.taxable_amount AS taxableAmount,
         s.cgst, s.sgst, s.igst, s.total_amount AS totalAmount,
         g.rate AS gstRate, s.fy_year AS fyYear
  FROM sales s
  LEFT JOIN gst_rates g ON g.id = s.gst_rate_id
`
const COUNT_SALE = `SELECT COUNT(*) AS total FROM sales s LEFT JOIN gst_rates g ON g.id = s.gst_rate_id`

function mapRow(r: any) {
  return { ...r, date: fromDbDate(r.date) }
}

const SEARCH_COLUMNS = ['s.bill_no', 's.party_name', 's.gstin', 's.fy_year']

const SALE_SORT_MAP: Record<string, string> = {
  billNo: 's.bill_no',
  date: 's.bill_date',
  partyName: 's.party_name',
  gstin: 's.gstin',
  hsnSac: 's.hsn_sac',
  taxableAmount: 's.taxable_amount',
  cgst: 's.cgst',
  sgst: 's.sgst',
  igst: 's.igst',
  totalAmount: 's.total_amount',
  gstRate: 'g.rate',
  fyYear: 's.fy_year',
}
const SALE_DEFAULT_SORT = 's.bill_date DESC'

interface SalesFilterArgs {
  search?: string
  fyYear?: string
  dateFrom?: string
  dateTo?: string
}

/** Shared WHERE-building — single source of truth used by both the paginated
 * GraphQL query and the unpaginated export route. */
export function buildSalesWhere({ search, fyYear, dateFrom, dateTo }: SalesFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (fyYear) { where.push('s.fy_year = ?'); params.push(fyYear) }
  if (dateFrom) { where.push('s.bill_date >= ?'); params.push(dateFrom) }
  if (dateTo) { where.push('s.bill_date <= ?'); params.push(dateTo) }
  if (search) { const s = likeSearch(SEARCH_COLUMNS, search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

/** All rows matching the given filters/sort, no LIMIT/OFFSET — used by the export route. */
export async function fetchAllSalesForExport(
  args: SalesFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildSalesWhere(args)
  const orderExpr = args.sortBy && SALE_SORT_MAP[args.sortBy]
    ? `${SALE_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : SALE_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SALE}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows.map(mapRow)
}

export const salesResolvers = {
  Query: {
    async sales(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir, fyYear, dateFrom, dateTo }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC'; fyYear?: string; dateFrom?: string; dateTo?: string },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildSalesWhere({ search, fyYear, dateFrom, dateTo })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_SALE,
        countSelect: COUNT_SALE,
        where, params,
        sortMap: SALE_SORT_MAP,
        defaultSort: SALE_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items: items.map(mapRow),
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async salesFyYears(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT DISTINCT fy_year AS fyYear FROM sales ORDER BY fy_year DESC')
      return rows.map(r => r.fyYear)
    },
    async salesNextId(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM sales')
      return rows[0].nextId
    },
    async sale(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SALE} WHERE s.id = ?`, [id])
      return rows[0] ? mapRow(rows[0]) : null
    },
  },

  Mutation: {
    async createSale(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const gstRateId = await resolveGstRateId(pool, input.gstRate, input.igst)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO sales (bill_no, bill_date, party_id, party_name, gstin, hsn_sac, taxable_amount, gst_rate_id, cgst, sgst, igst, total_amount, fy_year)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [input.billNo, toDbDate(input.date), partyId, input.partyName, input.gstin ?? null, input.hsnSac ?? null,
         input.taxableAmount ?? null, gstRateId, input.cgst ?? null, input.sgst ?? null, input.igst ?? null,
         input.totalAmount ?? null, input.fyYear],
      )
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'Sale', entityId: result.insertId, detail: input.billNo })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SALE} WHERE s.id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateSale(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const gstRateId = await resolveGstRateId(pool, input.gstRate, input.igst)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE sales SET bill_no=?, bill_date=?, party_id=?, party_name=?, gstin=?, hsn_sac=?, taxable_amount=?,
                gst_rate_id=?, cgst=?, sgst=?, igst=?, total_amount=?, fy_year=?
         WHERE id=?`,
        [input.billNo, toDbDate(input.date), partyId, input.partyName, input.gstin ?? null, input.hsnSac ?? null,
         input.taxableAmount ?? null, gstRateId, input.cgst ?? null, input.sgst ?? null, input.igst ?? null,
         input.totalAmount ?? null, input.fyYear, id],
      )
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'Sale', entityId: id, detail: input.billNo })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SALE} WHERE s.id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteSale(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM sales WHERE id = ?', [id])
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Sale', entityId: id })
      return result.affectedRows > 0
    },
    async deleteSales(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM sales WHERE id IN (?)', [ids])
      await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Sale', detail: `${ids.length} records: ${ids.join(', ')}` })
      return true
    },
  },
}
