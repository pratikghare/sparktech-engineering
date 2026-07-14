import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, resolvePartyId, resolveGstRateId, likeSearch, paginate } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_PURCHASE = `
  SELECT p.id, p.bill_no AS billNo, p.bill_date AS date, p.party_name AS partyName,
         p.gstin, p.hsn_sac AS hsnSac, p.taxable_amount AS taxableAmount,
         p.cgst, p.sgst, p.igst, p.total_amount AS totalAmount,
         g.rate AS gstRate, p.fy_year AS fyYear
  FROM purchases p
  LEFT JOIN gst_rates g ON g.id = p.gst_rate_id
`
const COUNT_PURCHASE = `SELECT COUNT(*) AS total FROM purchases p LEFT JOIN gst_rates g ON g.id = p.gst_rate_id`

function mapRow(r: any) {
  return { ...r, date: fromDbDate(r.date) }
}

const SEARCH_COLUMNS = ['p.bill_no', 'p.party_name', 'p.gstin', 'p.fy_year']

const PURCHASE_SORT_MAP: Record<string, string> = {
  billNo: 'p.bill_no',
  date: 'p.bill_date',
  partyName: 'p.party_name',
  gstin: 'p.gstin',
  hsnSac: 'p.hsn_sac',
  taxableAmount: 'p.taxable_amount',
  cgst: 'p.cgst',
  sgst: 'p.sgst',
  igst: 'p.igst',
  totalAmount: 'p.total_amount',
  gstRate: 'g.rate',
  fyYear: 'p.fy_year',
}
const PURCHASE_DEFAULT_SORT = 'p.bill_date DESC'

interface PurchasesFilterArgs {
  search?: string
  fyYear?: string
  dateFrom?: string
  dateTo?: string
}

export function buildPurchasesWhere({ search, fyYear, dateFrom, dateTo }: PurchasesFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (fyYear) { where.push('p.fy_year = ?'); params.push(fyYear) }
  if (dateFrom) { where.push('p.bill_date >= ?'); params.push(dateFrom) }
  if (dateTo) { where.push('p.bill_date <= ?'); params.push(dateTo) }
  if (search) { const s = likeSearch(SEARCH_COLUMNS, search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllPurchasesForExport(
  args: PurchasesFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildPurchasesWhere(args)
  const orderExpr = args.sortBy && PURCHASE_SORT_MAP[args.sortBy]
    ? `${PURCHASE_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : PURCHASE_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PURCHASE}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows.map(mapRow)
}

export const purchasesResolvers = {
  Query: {
    async purchases(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir, fyYear, dateFrom, dateTo }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC'; fyYear?: string; dateFrom?: string; dateTo?: string },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildPurchasesWhere({ search, fyYear, dateFrom, dateTo })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_PURCHASE,
        countSelect: COUNT_PURCHASE,
        where, params,
        sortMap: PURCHASE_SORT_MAP,
        defaultSort: PURCHASE_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items: items.map(mapRow),
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async purchasesFyYears(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT DISTINCT fy_year AS fyYear FROM purchases ORDER BY fy_year DESC')
      return rows.map(r => r.fyYear)
    },
    async purchasesNextId(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM purchases')
      return rows[0].nextId
    },
    async purchase(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PURCHASE} WHERE p.id = ?`, [id])
      return rows[0] ? mapRow(rows[0]) : null
    },
  },

  Mutation: {
    async createPurchase(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const gstRateId = await resolveGstRateId(pool, input.gstRate, input.igst)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO purchases (bill_no, bill_date, party_id, party_name, gstin, hsn_sac, taxable_amount, gst_rate_id, cgst, sgst, igst, total_amount, fy_year)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [input.billNo, toDbDate(input.date), partyId, input.partyName, input.gstin ?? null, input.hsnSac ?? null,
         input.taxableAmount ?? null, gstRateId, input.cgst ?? null, input.sgst ?? null, input.igst ?? null,
         input.totalAmount ?? null, input.fyYear],
      )
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'Purchase', entityId: result.insertId, detail: input.billNo })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PURCHASE} WHERE p.id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updatePurchase(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const gstRateId = await resolveGstRateId(pool, input.gstRate, input.igst)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE purchases SET bill_no=?, bill_date=?, party_id=?, party_name=?, gstin=?, hsn_sac=?, taxable_amount=?,
                gst_rate_id=?, cgst=?, sgst=?, igst=?, total_amount=?, fy_year=?
         WHERE id=?`,
        [input.billNo, toDbDate(input.date), partyId, input.partyName, input.gstin ?? null, input.hsnSac ?? null,
         input.taxableAmount ?? null, gstRateId, input.cgst ?? null, input.sgst ?? null, input.igst ?? null,
         input.totalAmount ?? null, input.fyYear, id],
      )
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'Purchase', entityId: id, detail: input.billNo })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PURCHASE} WHERE p.id = ?`, [id])
      return mapRow(rows[0])
    },
    async deletePurchase(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM purchases WHERE id = ?', [id])
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Purchase', entityId: id })
      return result.affectedRows > 0
    },
    async deletePurchases(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM purchases WHERE id IN (?)', [ids])
      await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Purchase', detail: `${ids.length} records: ${ids.join(', ')}` })
      return true
    },
  },
}
