import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, resolvePartyId, resolveGstRateId, likeSearch } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_SALE = `
  SELECT s.id, s.bill_no AS billNo, s.bill_date AS date, s.party_name AS partyName,
         s.gstin, s.hsn_sac AS hsnSac, s.taxable_amount AS taxableAmount,
         s.cgst, s.sgst, s.igst, s.total_amount AS totalAmount,
         g.rate AS gstRate, s.fy_year AS fyYear
  FROM sales s
  LEFT JOIN gst_rates g ON g.id = s.gst_rate_id
`

function mapRow(r: any) {
  return { ...r, date: fromDbDate(r.date) }
}

const SEARCH_COLUMNS = ['s.bill_no', 's.party_name', 's.gstin', 's.fy_year']

export const salesResolvers = {
  Query: {
    async sales(_: unknown, { fyYear, search }: { fyYear?: string; search?: string }, ctx: GqlContext) {
      requireAuth(ctx)
      const where: string[] = []
      const params: unknown[] = []
      if (fyYear) { where.push('s.fy_year = ?'); params.push(fyYear) }
      if (search) { const s = likeSearch(SEARCH_COLUMNS, search); where.push(s.clause); params.push(...s.params) }
      const sql = SELECT_SALE + (where.length ? ` WHERE ${where.join(' AND ')}` : '') + ' ORDER BY s.bill_date DESC'
      const [rows] = await pool.query<RowDataPacket[]>(sql, params)
      return rows.map(mapRow)
    },
    async sale(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SALE} WHERE s.id = ?`, [id])
      return rows[0] ? mapRow(rows[0]) : null
    },
  },

  Mutation: {
    async createSale(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const gstRateId = await resolveGstRateId(pool, input.gstRate, input.igst)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO sales (bill_no, bill_date, party_id, party_name, gstin, hsn_sac, taxable_amount, gst_rate_id, cgst, sgst, igst, total_amount, fy_year)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [input.billNo, toDbDate(input.date), partyId, input.partyName, input.gstin ?? null, input.hsnSac ?? null,
         input.taxableAmount ?? null, gstRateId, input.cgst ?? null, input.sgst ?? null, input.igst ?? null,
         input.totalAmount ?? null, input.fyYear],
      )
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SALE} WHERE s.id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateSale(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      requireAuth(ctx)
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
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SALE} WHERE s.id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteSale(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM sales WHERE id = ?', [id])
      return result.affectedRows > 0
    },
    async deleteSales(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM sales WHERE id IN (?)', [ids])
      return true
    },
  },
}
