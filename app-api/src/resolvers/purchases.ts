import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, resolvePartyId, resolveGstRateId, likeSearch } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_PURCHASE = `
  SELECT p.id, p.bill_no AS billNo, p.bill_date AS date, p.party_name AS partyName,
         p.gstin, p.hsn_sac AS hsnSac, p.taxable_amount AS taxableAmount,
         p.cgst, p.sgst, p.igst, p.total_amount AS totalAmount,
         g.rate AS gstRate, p.fy_year AS fyYear
  FROM purchases p
  LEFT JOIN gst_rates g ON g.id = p.gst_rate_id
`

function mapRow(r: any) {
  return { ...r, date: fromDbDate(r.date) }
}

const SEARCH_COLUMNS = ['p.bill_no', 'p.party_name', 'p.gstin', 'p.fy_year']

export const purchasesResolvers = {
  Query: {
    async purchases(_: unknown, { fyYear, search }: { fyYear?: string; search?: string }, ctx: GqlContext) {
      requireAuth(ctx)
      const where: string[] = []
      const params: unknown[] = []
      if (fyYear) { where.push('p.fy_year = ?'); params.push(fyYear) }
      if (search) { const s = likeSearch(SEARCH_COLUMNS, search); where.push(s.clause); params.push(...s.params) }
      const sql = SELECT_PURCHASE + (where.length ? ` WHERE ${where.join(' AND ')}` : '') + ' ORDER BY p.bill_date DESC'
      const [rows] = await pool.query<RowDataPacket[]>(sql, params)
      return rows.map(mapRow)
    },
    async purchase(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PURCHASE} WHERE p.id = ?`, [id])
      return rows[0] ? mapRow(rows[0]) : null
    },
  },

  Mutation: {
    async createPurchase(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const gstRateId = await resolveGstRateId(pool, input.gstRate, input.igst)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO purchases (bill_no, bill_date, party_id, party_name, gstin, hsn_sac, taxable_amount, gst_rate_id, cgst, sgst, igst, total_amount, fy_year)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [input.billNo, toDbDate(input.date), partyId, input.partyName, input.gstin ?? null, input.hsnSac ?? null,
         input.taxableAmount ?? null, gstRateId, input.cgst ?? null, input.sgst ?? null, input.igst ?? null,
         input.totalAmount ?? null, input.fyYear],
      )
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PURCHASE} WHERE p.id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updatePurchase(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      requireAuth(ctx)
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
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PURCHASE} WHERE p.id = ?`, [id])
      return mapRow(rows[0])
    },
    async deletePurchase(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM purchases WHERE id = ?', [id])
      return result.affectedRows > 0
    },
    async deletePurchases(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM purchases WHERE id IN (?)', [ids])
      return true
    },
  },
}
