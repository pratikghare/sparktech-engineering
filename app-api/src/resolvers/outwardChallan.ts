import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, resolvePartyId, likeSearch, paginate } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_OUTWARD = `
  SELECT id, challan_no AS challanNo, out_date AS date, description, qty, thickness, party_name AS partyName,
         input_wt_per_pc AS inputWtPerPc, total_wt AS totalWt, rate, total
  FROM outward_challan
`
const COUNT_OUTWARD = 'SELECT COUNT(*) AS total FROM outward_challan'

function mapRow(r: any) {
  return { ...r, challanNo: String(r.challanNo), date: fromDbDate(r.date) }
}

async function nextChallanNo(): Promise<number> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT MAX(CAST(challan_no AS UNSIGNED)) AS maxChallan FROM outward_challan",
  )
  return (rows[0]?.maxChallan ?? 0) + 1
}

const SEARCH_COLUMNS = ['challan_no', 'description', 'party_name']

const OUTWARD_SORT_MAP: Record<string, string> = {
  challanNo: 'CAST(challan_no AS UNSIGNED)',
  date: 'out_date',
  description: 'description',
  qty: 'qty',
  thickness: 'thickness',
  partyName: 'party_name',
  inputWtPerPc: 'input_wt_per_pc',
  totalWt: 'total_wt',
  rate: 'rate',
  total: 'total',
}
const OUTWARD_DEFAULT_SORT = 'out_date DESC'

interface OutwardFilterArgs {
  search?: string
  partyName?: string
  dateFrom?: string
  dateTo?: string
}

export function buildOutwardChallanWhere({ search, partyName, dateFrom, dateTo }: OutwardFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (partyName) { where.push('party_name = ?'); params.push(partyName) }
  if (dateFrom) { where.push('out_date >= ?'); params.push(dateFrom) }
  if (dateTo) { where.push('out_date <= ?'); params.push(dateTo) }
  if (search) { const s = likeSearch(SEARCH_COLUMNS, search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllOutwardChallanForExport(
  args: OutwardFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildOutwardChallanWhere(args)
  const orderExpr = args.sortBy && OUTWARD_SORT_MAP[args.sortBy]
    ? `${OUTWARD_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : OUTWARD_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_OUTWARD}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows.map(mapRow)
}

export const outwardChallanResolvers = {
  Query: {
    async outwardChallans(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir, partyName, dateFrom, dateTo }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC'; partyName?: string; dateFrom?: string; dateTo?: string },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildOutwardChallanWhere({ search, partyName, dateFrom, dateTo })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_OUTWARD,
        countSelect: COUNT_OUTWARD,
        where, params,
        sortMap: OUTWARD_SORT_MAP,
        defaultSort: OUTWARD_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items: items.map(mapRow),
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async outwardNextChallanNo(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      return nextChallanNo()
    },
  },

  Mutation: {
    async createOutwardChallan(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const challanNo = await nextChallanNo()
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO outward_challan (challan_no, out_date, description, qty, thickness, party_id, party_name, input_wt_per_pc, total_wt, rate, total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [challanNo, toDbDate(input.date), input.description, input.qty ?? null, input.thickness ?? null,
         partyId, input.partyName, input.inputWtPerPc ?? null, input.totalWt ?? null, input.rate ?? null, input.total ?? null],
      )
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'OutwardChallan', entityId: result.insertId, detail: String(challanNo) })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_OUTWARD} WHERE id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateOutwardChallan(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE outward_challan SET out_date=?, description=?, qty=?, thickness=?, party_id=?, party_name=?,
                input_wt_per_pc=?, total_wt=?, rate=?, total=?
         WHERE id=?`,
        [toDbDate(input.date), input.description, input.qty ?? null, input.thickness ?? null,
         partyId, input.partyName, input.inputWtPerPc ?? null, input.totalWt ?? null, input.rate ?? null, input.total ?? null, id],
      )
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'OutwardChallan', entityId: id })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_OUTWARD} WHERE id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteOutwardChallan(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM outward_challan WHERE id = ?', [id])
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'OutwardChallan', entityId: id })
      return result.affectedRows > 0
    },
    async deleteOutwardChallans(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM outward_challan WHERE id IN (?)', [ids])
      await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'OutwardChallan', detail: `${ids.length} records: ${ids.join(', ')}` })
      return true
    },
  },
}
