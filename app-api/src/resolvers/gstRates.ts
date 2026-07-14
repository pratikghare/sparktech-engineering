import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader } from '../db/helpers'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_GST_RATE = `
  SELECT id, rate, type, cgst_rate AS cgstRate, sgst_rate AS sgstRate, igst_rate AS igstRate
  FROM gst_rates
`

export const gstRatesResolvers = {
  Query: {
    async gstRates(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_GST_RATE} ORDER BY rate`)
      return rows
    },
  },

  Mutation: {
    async createGstRate(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        'INSERT INTO gst_rates (rate, type, cgst_rate, sgst_rate, igst_rate) VALUES (?, ?, ?, ?, ?)',
        [input.rate, input.type, input.cgstRate ?? null, input.sgstRate ?? null, input.igstRate ?? null],
      )
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_GST_RATE} WHERE id = ?`, [result.insertId])
      return rows[0]
    },
    async updateGstRate(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        'UPDATE gst_rates SET rate=?, type=?, cgst_rate=?, sgst_rate=?, igst_rate=? WHERE id=?',
        [input.rate, input.type, input.cgstRate ?? null, input.sgstRate ?? null, input.igstRate ?? null, id],
      )
      if (result.affectedRows === 0) return null
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_GST_RATE} WHERE id = ?`, [id])
      return rows[0]
    },
    async deleteGstRate(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM gst_rates WHERE id = ?', [id])
      return result.affectedRows > 0
    },
  },
}
