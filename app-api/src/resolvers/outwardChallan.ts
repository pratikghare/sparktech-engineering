import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, resolvePartyId } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_OUTWARD = `
  SELECT id, challan_no AS challanNo, out_date AS date, description, qty, thickness, party_name AS partyName,
         input_wt_per_pc AS inputWtPerPc, total_wt AS totalWt, rate, total
  FROM outward_challan
`

function mapRow(r: any) {
  return { ...r, challanNo: String(r.challanNo), date: fromDbDate(r.date) }
}

async function nextChallanNo(): Promise<number> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT MAX(CAST(challan_no AS UNSIGNED)) AS maxChallan FROM outward_challan",
  )
  return (rows[0]?.maxChallan ?? 0) + 1
}

export const outwardChallanResolvers = {
  Query: {
    async outwardChallans(
      _: unknown,
      { partyName, dateFrom, dateTo }: { partyName?: string; dateFrom?: string; dateTo?: string },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const where: string[] = []
      const params: unknown[] = []
      if (partyName) { where.push('party_name = ?'); params.push(partyName) }
      if (dateFrom) { where.push('out_date >= ?'); params.push(dateFrom) }
      if (dateTo) { where.push('out_date <= ?'); params.push(dateTo) }
      const sql = SELECT_OUTWARD + (where.length ? ` WHERE ${where.join(' AND ')}` : '') + ' ORDER BY out_date DESC'
      const [rows] = await pool.query<RowDataPacket[]>(sql, params)
      return rows.map(mapRow)
    },
  },

  Mutation: {
    async createOutwardChallan(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const challanNo = await nextChallanNo()
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO outward_challan (challan_no, out_date, description, qty, thickness, party_id, party_name, input_wt_per_pc, total_wt, rate, total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [challanNo, toDbDate(input.date), input.description, input.qty ?? null, input.thickness ?? null,
         partyId, input.partyName, input.inputWtPerPc ?? null, input.totalWt ?? null, input.rate ?? null, input.total ?? null],
      )
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_OUTWARD} WHERE id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateOutwardChallan(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE outward_challan SET out_date=?, description=?, qty=?, thickness=?, party_id=?, party_name=?,
                input_wt_per_pc=?, total_wt=?, rate=?, total=?
         WHERE id=?`,
        [toDbDate(input.date), input.description, input.qty ?? null, input.thickness ?? null,
         partyId, input.partyName, input.inputWtPerPc ?? null, input.totalWt ?? null, input.rate ?? null, input.total ?? null, id],
      )
      if (result.affectedRows === 0) return null
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_OUTWARD} WHERE id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteOutwardChallan(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM outward_challan WHERE id = ?', [id])
      return result.affectedRows > 0
    },
    async deleteOutwardChallans(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM outward_challan WHERE id IN (?)', [ids])
      return true
    },
  },
}
