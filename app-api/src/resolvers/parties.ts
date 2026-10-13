import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, likeSearch, paginate } from '../db/helpers'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_PARTY = 'SELECT id, name, gstin FROM parties'
const COUNT_PARTY = 'SELECT COUNT(*) AS total FROM parties'

const PARTY_SORT_MAP: Record<string, string> = {
  name: 'name',
  gstin: 'gstin',
}
const PARTY_DEFAULT_SORT = 'name ASC'

interface PartyFilterArgs {
  search?: string
}

export function buildPartiesWhere({ search }: PartyFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (search) { const s = likeSearch(['name', 'gstin'], search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllPartiesForExport(
  args: PartyFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildPartiesWhere(args)
  const orderExpr = args.sortBy && PARTY_SORT_MAP[args.sortBy]
    ? `${PARTY_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : PARTY_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PARTY}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows
}

export const partiesResolvers = {
  Query: {
    async parties(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC' },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildPartiesWhere({ search })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_PARTY,
        countSelect: COUNT_PARTY,
        where, params,
        sortMap: PARTY_SORT_MAP,
        defaultSort: PARTY_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items,
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async partiesNextId(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM parties')
      return rows[0].nextId
    },
  },

  Mutation: {
    async createParty(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('INSERT INTO parties (name, gstin) VALUES (?, ?)', [input.name, input.gstin ?? null])
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'Party', entityId: result.insertId, detail: input.name })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PARTY} WHERE id = ?`, [result.insertId])
      return rows[0]
    },
    async updateParty(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('UPDATE parties SET name=?, gstin=? WHERE id=?', [input.name, input.gstin ?? null, id])
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'Party', entityId: id, detail: input.name })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_PARTY} WHERE id = ?`, [id])
      return rows[0]
    },
    async deleteParty(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM parties WHERE id = ?', [id])
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Party', entityId: id })
      return result.affectedRows > 0
    },
  },
}
