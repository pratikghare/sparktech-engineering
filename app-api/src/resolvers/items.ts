import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader } from '../db/helpers'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_ITEM = 'SELECT id, name, category FROM items'

export const itemsResolvers = {
  Query: {
    async items(_: unknown, { category }: { category?: string }, ctx: GqlContext) {
      requireAuth(ctx)
      const where = category ? ' WHERE category = ?' : ''
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ITEM}${where} ORDER BY name`, category ? [category] : [])
      return rows
    },
  },

  Mutation: {
    async createItem(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('INSERT INTO items (name, category) VALUES (?, ?)', [input.name, input.category])
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ITEM} WHERE id = ?`, [result.insertId])
      return rows[0]
    },
    async updateItem(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('UPDATE items SET name=?, category=? WHERE id=?', [input.name, input.category, id])
      if (result.affectedRows === 0) return null
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ITEM} WHERE id = ?`, [id])
      return rows[0]
    },
    async deleteItem(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM items WHERE id = ?', [id])
      return result.affectedRows > 0
    },
  },
}
