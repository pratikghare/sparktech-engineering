import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, resolvePartyId, likeSearch, paginate } from '../db/helpers'
import { toDbDate, fromDbDate } from '../db/dates'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_MATERIAL = `
  SELECT id, in_date AS date, party_name AS partyName, description, qty, unit, rate, payment, site_name AS siteName
  FROM material_inward
`
const COUNT_MATERIAL = 'SELECT COUNT(*) AS total FROM material_inward'

function mapRow(r: any) {
  return { ...r, date: fromDbDate(r.date) }
}

const SEARCH_COLUMNS = ['party_name', 'description', 'site_name']

const MATERIAL_SORT_MAP: Record<string, string> = {
  date: 'in_date',
  partyName: 'party_name',
  description: 'description',
  qty: 'qty',
  unit: 'unit',
  rate: 'rate',
  payment: 'payment',
  siteName: 'site_name',
}
const MATERIAL_DEFAULT_SORT = 'in_date DESC'

interface MaterialFilterArgs {
  search?: string
  siteName?: string
  dateFrom?: string
  dateTo?: string
}

export function buildMaterialInwardWhere({ search, siteName, dateFrom, dateTo }: MaterialFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (siteName) { where.push('site_name = ?'); params.push(siteName) }
  if (dateFrom) { where.push('in_date >= ?'); params.push(dateFrom) }
  if (dateTo) { where.push('in_date <= ?'); params.push(dateTo) }
  if (search) { const s = likeSearch(SEARCH_COLUMNS, search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllMaterialInwardForExport(
  args: MaterialFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildMaterialInwardWhere(args)
  const orderExpr = args.sortBy && MATERIAL_SORT_MAP[args.sortBy]
    ? `${MATERIAL_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : MATERIAL_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_MATERIAL}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows.map(mapRow)
}

export const materialInwardResolvers = {
  Query: {
    async materialInward(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir, siteName, dateFrom, dateTo }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC'; siteName?: string; dateFrom?: string; dateTo?: string },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildMaterialInwardWhere({ search, siteName, dateFrom, dateTo })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_MATERIAL,
        countSelect: COUNT_MATERIAL,
        where, params,
        sortMap: MATERIAL_SORT_MAP,
        defaultSort: MATERIAL_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items: items.map(mapRow),
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async materialInwardNextId(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM material_inward')
      return rows[0].nextId
    },
  },

  Mutation: {
    async createMaterialInward(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO material_inward (in_date, party_id, party_name, description, qty, unit, rate, payment, site_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [toDbDate(input.date), partyId, input.partyName ?? null, input.description, input.qty ?? null,
         input.unit ?? null, input.rate ?? null, input.payment ?? null, input.siteName ?? null],
      )
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'MaterialInward', entityId: result.insertId })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_MATERIAL} WHERE id = ?`, [result.insertId])
      return mapRow(rows[0])
    },
    async updateMaterialInward(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const partyId = await resolvePartyId(pool, input.partyName)
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE material_inward SET in_date=?, party_id=?, party_name=?, description=?, qty=?, unit=?, rate=?, payment=?, site_name=?
         WHERE id=?`,
        [toDbDate(input.date), partyId, input.partyName ?? null, input.description, input.qty ?? null,
         input.unit ?? null, input.rate ?? null, input.payment ?? null, input.siteName ?? null, id],
      )
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'MaterialInward', entityId: id })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_MATERIAL} WHERE id = ?`, [id])
      return mapRow(rows[0])
    },
    async deleteMaterialInward(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM material_inward WHERE id = ?', [id])
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'MaterialInward', entityId: id })
      return result.affectedRows > 0
    },
    async deleteMaterialInwards(_: unknown, { ids }: { ids: number[] }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      if (!ids.length) return true
      await pool.query('DELETE FROM material_inward WHERE id IN (?)', [ids])
      await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'MaterialInward', detail: `${ids.length} records: ${ids.join(', ')}` })
      return true
    },
  },
}
