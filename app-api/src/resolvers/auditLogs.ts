import { pool } from '../db/pool'
import { RowDataPacket, likeSearch, paginate } from '../db/helpers'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_AUDIT = `
  SELECT id, email, action, entity, entity_id AS entityId, detail, created_at AS createdAt
  FROM audit_logs
`
const COUNT_AUDIT = 'SELECT COUNT(*) AS total FROM audit_logs'

const AUDIT_SORT_MAP: Record<string, string> = {
  email: 'email',
  action: 'action',
  entity: 'entity',
  createdAt: 'created_at',
}
const AUDIT_DEFAULT_SORT = 'created_at DESC'

function mapRow(r: any) {
  return { ...r, createdAt: new Date(r.createdAt).toISOString() }
}

export const auditLogsResolvers = {
  Query: {
    async auditLogs(
      _: unknown,
      { page, pageSize, search, sortBy, sortDir, entity, action, dateFrom, dateTo }: {
        page?: number; pageSize?: number; search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC'
        entity?: string; action?: string; dateFrom?: string; dateTo?: string
      },
      ctx: GqlContext,
    ) {
      requireAuth(ctx)
      const where: string[] = []
      const params: unknown[] = []
      if (entity) { where.push('entity = ?'); params.push(entity) }
      if (action) { where.push('action = ?'); params.push(action) }
      if (dateFrom) { where.push('DATE(created_at) >= ?'); params.push(dateFrom) }
      if (dateTo) { where.push('DATE(created_at) <= ?'); params.push(dateTo) }
      if (search) { const s = likeSearch(['email', 'detail', 'entity_id'], search); where.push(s.clause); params.push(...s.params) }

      const { items, totalCount, page: p, pageSize: ps, totalPages } = await paginate<RowDataPacket>(pool, {
        baseSelect: SELECT_AUDIT,
        countSelect: COUNT_AUDIT,
        where, params,
        sortMap: AUDIT_SORT_MAP,
        defaultSort: AUDIT_DEFAULT_SORT,
        sortBy, sortDir, page, pageSize,
      })
      return {
        items: items.map(mapRow),
        pageInfo: { page: p, pageSize: ps, totalCount, totalPages },
      }
    },
    async auditEntities(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>('SELECT DISTINCT entity FROM audit_logs ORDER BY entity')
      return rows.map(r => r.entity)
    },
  },
}
