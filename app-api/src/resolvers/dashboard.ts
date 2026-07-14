import { pool } from '../db/pool'
import { RowDataPacket } from '../db/helpers'
import { requireAuth, type GqlContext } from '../auth'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const dashboardResolvers = {
  Query: {
    async dashboardStats(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [[salesRow]] = await pool.query<RowDataPacket[]>(
        'SELECT COALESCE(SUM(total_amount), 0) AS total, COUNT(*) AS cnt FROM sales',
      )
      const [[purchRow]] = await pool.query<RowDataPacket[]>(
        'SELECT COALESCE(SUM(total_amount), 0) AS total, COUNT(*) AS cnt FROM purchases',
      )
      const [[labourRow]] = await pool.query<RowDataPacket[]>(
        'SELECT COALESCE(SUM(payment), 0) AS total FROM labour_payments',
      )
      const [[materialRow]] = await pool.query<RowDataPacket[]>(
        'SELECT COALESCE(SUM(payment), 0) AS total FROM material_inward',
      )
      const [[siteExpRow]] = await pool.query<RowDataPacket[]>(
        'SELECT COALESCE(SUM(payment), 0) AS total FROM site_expenses',
      )
      const [[challanRow]] = await pool.query<RowDataPacket[]>(
        'SELECT COUNT(*) AS cnt FROM outward_challan',
      )

      const totalSales = salesRow.total
      const totalPurchases = purchRow.total
      const totalLabour = labourRow.total
      const totalMaterial = materialRow.total
      const totalSiteExpenses = siteExpRow.total
      const totalExpenses = totalLabour + totalMaterial + totalSiteExpenses
      const netPL = totalSales - totalPurchases - totalExpenses

      return {
        totalSales, totalPurchases, totalLabour, totalMaterial,
        totalSiteExpenses, totalExpenses, netPL,
        salesCount: salesRow.cnt,
        purchasesCount: purchRow.cnt,
        totalChallans: challanRow.cnt,
      }
    },

    async monthlyFigures(_: unknown, { last = 15 }: { last?: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [salesRows] = await pool.query<RowDataPacket[]>(
        `SELECT DATE_FORMAT(bill_date, '%Y-%m') AS ym, SUM(total_amount) AS total FROM sales GROUP BY ym`,
      )
      const [purchRows] = await pool.query<RowDataPacket[]>(
        `SELECT DATE_FORMAT(bill_date, '%Y-%m') AS ym, SUM(total_amount) AS total FROM purchases GROUP BY ym`,
      )

      const map: Record<string, { month: string; sales: number; purchases: number }> = {}
      const ensure = (ym: string) => {
        if (!map[ym]) {
          const [yyyy, mm] = ym.split('-')
          map[ym] = { month: `${MONTHS[parseInt(mm) - 1]} '${yyyy.slice(-2)}`, sales: 0, purchases: 0 }
        }
      }
      salesRows.forEach(r => { ensure(r.ym); map[r.ym].sales += r.total ?? 0 })
      purchRows.forEach(r => { ensure(r.ym); map[r.ym].purchases += r.total ?? 0 })

      return Object.entries(map)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-last)
        .map(([, v]) => v)
    },

    async fyFigures(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [salesRows] = await pool.query<RowDataPacket[]>(
        'SELECT fy_year AS fy, SUM(total_amount) AS total FROM sales GROUP BY fy_year',
      )
      const [purchRows] = await pool.query<RowDataPacket[]>(
        'SELECT fy_year AS fy, SUM(total_amount) AS total FROM purchases GROUP BY fy_year',
      )

      const map: Record<string, { fy: string; sales: number; purchases: number }> = {}
      const ensure = (fy: string) => { if (!map[fy]) map[fy] = { fy, sales: 0, purchases: 0 } }
      salesRows.forEach(r => { if (!r.fy) return; ensure(r.fy); map[r.fy].sales += r.total ?? 0 })
      purchRows.forEach(r => { if (!r.fy) return; ensure(r.fy); map[r.fy].purchases += r.total ?? 0 })

      return Object.values(map).sort((a, b) => a.fy.localeCompare(b.fy))
    },

    async topCustomers(_: unknown, { limit = 5 }: { limit?: number }, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT party_name AS partyName, SUM(total_amount) AS total, COUNT(*) AS count
         FROM sales GROUP BY party_name ORDER BY total DESC LIMIT ?`,
        [limit],
      )
      return rows
    },
  },
}
