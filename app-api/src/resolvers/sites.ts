import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, likeSearch, paginate } from '../db/helpers'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_SITE = 'SELECT id, name FROM sites'
const COUNT_SITE = 'SELECT COUNT(*) AS total FROM sites'

const SITE_SORT_MAP: Record<string, string> = {
  name: 'name',
}
const SITE_DEFAULT_SORT = 'name ASC'

interface SiteFilterArgs {
  search?: string
}

export function buildSitesWhere({ search }: SiteFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (search) { const s = likeSearch(['name'], search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllSitesForExport(
  args: SiteFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildSitesWhere(args)
  const orderExpr = args.sortBy && SITE_SORT_MAP[args.sortBy]
    ? `${SITE_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : SITE_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows
}

export const sitesResolvers = {
  Query: {
    async sites(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC' },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildSitesWhere({ search })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_SITE,
        countSelect: COUNT_SITE,
        where, params,
        sortMap: SITE_SORT_MAP,
        defaultSort: SITE_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items,
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async sitesNextId(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM sites')
      return rows[0].nextId
    },
  },

  Mutation: {
    async createSite(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('INSERT INTO sites (name) VALUES (?)', [input.name])
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'Site', entityId: result.insertId, detail: input.name })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE} WHERE id = ?`, [result.insertId])
      return rows[0]
    },
    async updateSite(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('UPDATE sites SET name=? WHERE id=?', [input.name, id])
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'Site', entityId: id, detail: input.name })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_SITE} WHERE id = ?`, [id])
      return rows[0]
    },
    async deleteSite(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM sites WHERE id = ?', [id])
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Site', entityId: id })
      return result.affectedRows > 0
    },
  },
}
