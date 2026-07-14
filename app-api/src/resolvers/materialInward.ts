import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, resolvePartyId } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_MATERIAL = `
  SELECT id, in_date AS date, party_name AS partyName, description, qty, unit, rate, payment, site_name AS siteName
  FROM material_inward
`

function mapRow(r: any) {
  return { ...r, date: fromDbDate(r.date) }
}

export const materialInwardResolvers = {
  Query: {
    async materialInward(_: unknown, { siteName }: { siteName?: string }, ctx: GqlContext) {
      requireAuth(ctx)
      const where = siteName ? ' WHERE site_name = ?' : ''
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_MATERIAL}${where} ORDER BY in_date DESC`, siteName ? [siteName] : [])
      return rows.map(mapRow)
    },
  },

  Mutation: {
    async createMaterialInward(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO material_inward (in_date, party_id, party_name, description, qty, unit, rate, payment, site_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [toDbDate(input.date), partyId, input.partyName ?? null, input.description, input.qty ?? null,
         input.unit ?? null, input.rate ?? null, input.payment ?? null, input.siteName ?? null],
      )
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_MATERIAL} WHERE id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateMaterialInward(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE material_inward SET in_date=?, party_id=?, party_name=?, description=?, qty=?, unit=?, rate=?, payment=?, site_name=?
         WHERE id=?`,
        [toDbDate(input.date), partyId, input.partyName ?? null, input.description, input.qty ?? null,
         input.unit ?? null, input.rate ?? null, input.payment ?? null, input.siteName ?? null, id],
      )
      if (result.affectedRows === 0) return null
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_MATERIAL} WHERE id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteMaterialInward(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM material_inward WHERE id = ?', [id])
      return result.affectedRows > 0
    },
    async deleteMaterialInwards(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM material_inward WHERE id IN (?)', [ids])
      return true
    },
  },
}
