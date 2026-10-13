import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, resolvePartyId, likeSearch, paginate } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_SITE_EXPENSE = `
  SELECT id, exp_date AS date, party_name AS partyName, item, qty, payment,
         gst_invoice AS gstInvoice, site_name AS siteName
  FROM site_expenses
`
const COUNT_SITE_EXPENSE = 'SELECT COUNT(*) AS total FROM site_expenses'

function mapRow(r: any) {
  return { ...r, date: fromDbDate(r.date) }
}

const SEARCH_COLUMNS = ['party_name', 'item', 'gst_invoice', 'site_name']

const SITE_EXPENSE_SORT_MAP: Record<string, string> = {
  date: 'exp_date',
  partyName: 'party_name',
  item: 'item',
  qty: 'qty',
  payment: 'payment',
  gstInvoice: 'gst_invoice',
  siteName: 'site_name',
}
const SITE_EXPENSE_DEFAULT_SORT = 'exp_date DESC'

interface SiteExpenseFilterArgs {
  search?: string
  siteName?: string
  dateFrom?: string
  dateTo?: string
}

export function buildSiteExpensesWhere({ search, siteName, dateFrom, dateTo }: SiteExpenseFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (siteName) { where.push('site_name = ?'); params.push(siteName) }
  if (dateFrom) { where.push('exp_date >= ?'); params.push(dateFrom) }
  if (dateTo) { where.push('exp_date <= ?'); params.push(dateTo) }
  if (search) { const s = likeSearch(SEARCH_COLUMNS, search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllSiteExpensesForExport(
  args: SiteExpenseFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildSiteExpensesWhere(args)
  const orderExpr = args.sortBy && SITE_EXPENSE_SORT_MAP[args.sortBy]
    ? `${SITE_EXPENSE_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : SITE_EXPENSE_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE_EXPENSE}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows.map(mapRow)
}

export const siteExpensesResolvers = {
  Query: {
    async siteExpenses(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir, siteName, dateFrom, dateTo }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC'; siteName?: string; dateFrom?: string; dateTo?: string },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildSiteExpensesWhere({ search, siteName, dateFrom, dateTo })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_SITE_EXPENSE,
        countSelect: COUNT_SITE_EXPENSE,
        where, params,
        sortMap: SITE_EXPENSE_SORT_MAP,
        defaultSort: SITE_EXPENSE_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items: items.map(mapRow),
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async siteExpensesNextId(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM site_expenses')
      return rows[0].nextId
    },
  },

  Mutation: {
    async createSiteExpense(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO site_expenses (exp_date, party_id, party_name, item, qty, payment, gst_invoice, site_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [toDbDate(input.date), partyId, input.partyName ?? null, input.item, input.qty ?? null,
         input.payment ?? null, input.gstInvoice ?? null, input.siteName ?? null],
      )
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'SiteExpense', entityId: result.insertId })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE_EXPENSE} WHERE id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateSiteExpense(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE site_expenses SET exp_date=?, party_id=?, party_name=?, item=?, qty=?, payment=?, gst_invoice=?, site_name=?
         WHERE id=?`,
        [toDbDate(input.date), partyId, input.partyName ?? null, input.item, input.qty ?? null,
         input.payment ?? null, input.gstInvoice ?? null, input.siteName ?? null, id],
      )
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'SiteExpense', entityId: id })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE_EXPENSE} WHERE id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteSiteExpense(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM site_expenses WHERE id = ?', [id])
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'SiteExpense', entityId: id })
      return result.affectedRows > 0
    },
    async deleteSiteExpenses(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM site_expenses WHERE id IN (?)', [ids])
      await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'SiteExpense', detail: `${ids.length} records: ${ids.join(', ')}` })
      return true
    },
  },
}
