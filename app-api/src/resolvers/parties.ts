import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, likeSearch } from '../db/helpers'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_PARTY = 'SELECT id, name, gstin FROM parties'

export const partiesResolvers = {
  Query: {
    async parties(_: unknown, { search }: { search?: string }, ctx: GqlContext) {
      requireAuth(ctx)
      let sql = SELECT_PARTY
      const params: unknown[] = []
      if (search) {
        const s = likeSearch(['name', 'gstin'], search)
        sql += ` WHERE ${s.clause}`
        params.push(...s.params)
      }
      const [rows] = await pool.query<RowDataPacket[]>(`${sql} ORDER BY name`, params)
      return rows
    },
  },

  Mutation: {
    async createParty(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('INSERT INTO parties (name, gstin) VALUES (?, ?)', [input.name, input.gstin ?? null])
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PARTY} WHERE id = ?`, [result.insertId])
      return rows[0]
    },
    async updateParty(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('UPDATE parties SET name=?, gstin=? WHERE id=?', [input.name, input.gstin ?? null, id])
      if (result.affectedRows === 0) return null
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PARTY} WHERE id = ?`, [id])
      return rows[0]
    },
    async deleteParty(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM parties WHERE id = ?', [id])
      return result.affectedRows > 0
    },
  },
}
