import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, resolvePartyId } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_SITE_EXPENSE = `
  SELECT id, exp_date AS date, party_name AS partyName, item, qty, payment,
         gst_invoice AS gstInvoice, site_name AS siteName
  FROM site_expenses
`

function mapRow(r: any) {
  return { ...r, date: fromDbDate(r.date) }
}

export const siteExpensesResolvers = {
  Query: {
    async siteExpenses(_: unknown, { siteName }: { siteName?: string }, ctx: GqlContext) {
      requireAuth(ctx)
      const where = siteName ? ' WHERE site_name = ?' : ''
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE_EXPENSE}${where} ORDER BY exp_date DESC`, siteName ? [siteName] : [])
      return rows.map(mapRow)
    },
  },

  Mutation: {
    async createSiteExpense(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO site_expenses (exp_date, party_id, party_name, item, qty, payment, gst_invoice, site_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [toDbDate(input.date), partyId, input.partyName ?? null, input.item, input.qty ?? null,
         input.payment ?? null, input.gstInvoice ?? null, input.siteName ?? null],
      )
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE_EXPENSE} WHERE id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateSiteExpense(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE site_expenses SET exp_date=?, party_id=?, party_name=?, item=?, qty=?, payment=?, gst_invoice=?, site_name=?
         WHERE id=?`,
        [toDbDate(input.date), partyId, input.partyName ?? null, input.item, input.qty ?? null,
         input.payment ?? null, input.gstInvoice ?? null, input.siteName ?? null, id],
      )
      if (result.affectedRows === 0) return null
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE_EXPENSE} WHERE id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteSiteExpense(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM site_expenses WHERE id = ?', [id])
      return result.affectedRows > 0
    },
    async deleteSiteExpenses(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM site_expenses WHERE id IN (?)', [ids])
      return true
    },
  },
}
