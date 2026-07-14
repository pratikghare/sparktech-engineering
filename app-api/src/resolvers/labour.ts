import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_LABOUR = `
  SELECT id, pay_date AS date, labour, no_of_labour AS noOfLabour, work,
         rate_per_day AS ratePerDay, payment, site_name AS siteName
  FROM labour_payments
`

function mapRow(r: any) {
  return { ...r, date: fromDbDate(r.date) }
}

export const labourResolvers = {
  Query: {
    async labourPayments(_: unknown, { siteName }: { siteName?: string }, ctx: GqlContext) {
      requireAuth(ctx)
      const where = siteName ? ' WHERE site_name = ?' : ''
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LABOUR}${where} ORDER BY pay_date DESC`, siteName ? [siteName] : [])
      return rows.map(mapRow)
    },
    async labourPayment(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LABOUR} WHERE id = ?`, [id])
      return rows[0] ? mapRow(rows[0]) : null
    },
  },

  Mutation: {
    async createLabour(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO labour_payments (pay_date, labour, no_of_labour, work, rate_per_day, payment, site_name)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [toDbDate(input.date), input.labour, input.noOfLabour ?? null, input.work ?? null,
         input.ratePerDay ?? null, input.payment ?? null, input.siteName ?? null],
      )
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LABOUR} WHERE id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateLabour(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE labour_payments SET pay_date=?, labour=?, no_of_labour=?, work=?, rate_per_day=?, payment=?, site_name=?
         WHERE id=?`,
        [toDbDate(input.date), input.labour, input.noOfLabour ?? null, input.work ?? null,
         input.ratePerDay ?? null, input.payment ?? null, input.siteName ?? null, id],
      )
      if (result.affectedRows === 0) return null
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_LABOUR} WHERE id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteLabour(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM labour_payments WHERE id = ?', [id])
      return result.affectedRows > 0
    },
    async deleteLabours(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM labour_payments WHERE id IN (?)', [ids])
      return true
    },
  },
}
