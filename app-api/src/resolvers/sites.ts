import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader } from '../db/helpers'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_SITE = 'SELECT id, name FROM sites'

export const sitesResolvers = {
  Query: {
    async sites(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE} ORDER BY name`)
      return rows
    },
  },

  Mutation: {
    async createSite(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('INSERT INTO sites (name) VALUES (?)', [input.name])
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE} WHERE id = ?`, [result.insertId])
      return rows[0]
    },
    async updateSite(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('UPDATE sites SET name=? WHERE id=?', [input.name, id])
      if (result.affectedRows === 0) return null
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE} WHERE id = ?`, [id])
      return rows[0]
    },
    async deleteSite(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM sites WHERE id = ?', [id])
      return result.affectedRows > 0
    },
  },
}
