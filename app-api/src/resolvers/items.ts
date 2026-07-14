import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader, likeSearch, paginate } from '../db/helpers'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_ITEM = 'SELECT id, name, category FROM items'
const COUNT_ITEM = 'SELECT COUNT(*) AS total FROM items'

const ITEM_SORT_MAP: Record<string, string> = {
  name: 'name',
  category: 'category',
}
const ITEM_DEFAULT_SORT = 'name ASC'

interface ItemFilterArgs {
  search?: string
  category?: string
}

export function buildItemsWhere({ search, category }: ItemFilterArgs) {
  const where: string[] = []
  const params: unknown[] = []
  if (category) { where.push('category = ?'); params.push(category) }
  if (search) { const s = likeSearch(['name', 'category'], search); where.push(s.clause); params.push(...s.params) }
  return { where, params }
}

export async function fetchAllItemsForExport(
  args: ItemFilterArgs & { sortBy?: string; sortDir?: 'ASC' | 'DESC' },
) {
  const { where, params } = buildItemsWhere(args)
  const orderExpr = args.sortBy && ITEM_SORT_MAP[args.sortBy]
    ? `${ITEM_SORT_MAP[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
    : ITEM_DEFAULT_SORT
  const whereClause = where.length ? ` WHERE ${where.join(' AND ')}` : ''
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ITEM}${whereClause} ORDER BY ${orderExpr}`, params)
  return rows
}

export const itemsResolvers = {
  Query: {
    async items(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir, category }:
        { page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC'; category?: string },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const { where, params } = buildItemsWhere({ search, category })
      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_ITEM,
        countSelect: COUNT_ITEM,
        where, params,
        sortMap: ITEM_SORT_MAP,
        defaultSort: ITEM_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items,
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async itemsNextId(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT COALESCE(MAX(id), 0) + 1 AS nextId FROM items')
      return rows[0].nextId
    },
  },

  Mutation: {
    async createItem(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('INSERT INTO items (name, category) VALUES (?, ?)', [input.name, input.category])
      await logAudit(pool, { email: auth.email, action: 'CREATE', entity: 'Item', entityId: result.insertId, detail: input.name })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ITEM} WHERE id = ?`, [result.insertId])
      return rows[0]
    },
    async updateItem(_: unknown, { id, input }: { id: number; input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('UPDATE items SET name=?, category=? WHERE id=?', [input.name, input.category, id])
      if (result.affectedRows === 0) return null
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'Item', entityId: id, detail: input.name })
      const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ITEM} WHERE id = ?`, [id])
      return rows[0]
    },
    async deleteItem(_: unknown, { id }: { id: number }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      const [result] = await pool.query<ResultSetHeader>('DELETE FROM items WHERE id = ?', [id])
      if (result.affectedRows > 0) await logAudit(pool, { email: auth.email, action: 'DELETE', entity: 'Item', entityId: id })
      return result.affectedRows > 0
    },
  },
}
