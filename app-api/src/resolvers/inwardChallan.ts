import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, resolvePartyId } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_INWARD = `
  SELECT id, challan_no AS challanNo, in_date AS date, description, qty, unit, thickness, party_name AS partyName
  FROM inward_challan
`

function mapRow(r: any) {
  return { ...r, challanNo: String(r.challanNo), date: fromDbDate(r.date) }
}

export const inwardChallanResolvers = {
  Query: {
    async inwardChallans(_: unknown, { partyName }: { partyName?: string }, ctx: GqlContext) {
      requireAuth(ctx)
      const where = partyName ? ' WHERE party_name = ?' : ''
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_INWARD}${where} ORDER BY in_date DESC`, partyName ? [partyName] : [])
      return rows.map(mapRow)
    },
  },

  Mutation: {
    async createInwardChallan(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO inward_challan (challan_no, in_date, description, qty, unit, thickness, party_id, party_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [input.challanNo, toDbDate(input.date), input.description, input.qty ?? null,
         input.unit, input.thickness, partyId, input.partyName],
      )
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_INWARD} WHERE id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateInwardChallan(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE inward_challan SET challan_no=?, in_date=?, description=?, qty=?, unit=?, thickness=?, party_id=?, party_name=?
         WHERE id=?`,
        [input.challanNo, toDbDate(input.date), input.description, input.qty ?? null,
         input.unit, input.thickness, partyId, input.partyName, id],
      )
      if (result.affectedRows === 0) return null
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_INWARD} WHERE id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteInwardChallan(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM inward_challan WHERE id = ?', [id])
      return result.affectedRows > 0
    },
    async deleteInwardChallans(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM inward_challan WHERE id IN (?)', [ids])
      return true
    },
  },
}
