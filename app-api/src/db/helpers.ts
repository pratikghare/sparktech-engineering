import type { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise'

export async function resolvePartyId(pool: Pool, partyName: string | null | undefined): Promise<number | null> {
  if (!partyName) return null
  const [rows] = await pool.query<RowDataPacket[]>('SELECT id FROM parties WHERE name = ? LIMIT 1', [partyName])
  return rows.length ? rows[0].id : null
}

export async function resolveSiteId(pool: Pool, siteName: string | null | undefined): Promise<number | null> {
  if (!siteName) return null
  const [rows] = await pool.query<RowDataPacket[]>('SELECT id FROM sites WHERE name = ? LIMIT 1', [siteName])
  return rows.length ? rows[0].id : null
}

export async function resolveGstRateId(pool: Pool, rate: number | null | undefined, igst: number | null | undefined): Promise<number | null> {
  if (rate == null) return null
  const [rows] = await pool.query<RowDataPacket[]>('SELECT id, type FROM gst_rates WHERE rate = ?', [rate])
  if (!rows.length) return null
  if (igst && igst > 0) {
    const igstRow = rows.find(r => r.type === 'IGST')
    if (igstRow) return igstRow.id
  }
  const nonIgstRow = rows.find(r => r.type !== 'IGST')
  return (nonIgstRow ?? rows[0]).id
}

export function likeSearch(columns: string[], q: string): { clause: string; params: string[] } {
  const like = `%${q}%`
  const clause = `(${columns.map(c => `${c} LIKE ?`).join(' OR ')})`
  return { clause, params: columns.map(() => like) }
}

export interface PaginateArgs {
  /** SELECT ... FROM ... [JOIN ...] — no WHERE/ORDER BY/LIMIT */
  baseSelect: string
  /** SELECT COUNT(*) AS total FROM ... [same JOINs as baseSelect] — no WHERE */
  countSelect: string
  /** Parameterized WHERE fragments (already using '?'), ANDed together */
  where: string[]
  /** Params matching `where`, in order */
  params: unknown[]
  /** Logical sortBy field name -> real 'table.column' SQL expression */
  sortMap: Record<string, string>
  /** Used when sortBy is absent or not in sortMap, e.g. 's.bill_date DESC' */
  defaultSort: string
  sortBy?: string | null
  sortDir?: 'ASC' | 'DESC' | null
  page?: number | null
  pageSize?: number | null
}

export interface PageResult<T> {
  items: T[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export async function paginate<T extends RowDataPacket>(pool: Pool, args: PaginateArgs): Promise<PageResult<T>> {
  const page = Math.max(1, args.page ?? 1)
  const pageSize = Math.min(100, Math.max(1, args.pageSize ?? 20))
  const offset = (page - 1) * pageSize

  const whereClause = args.where.length ? ` WHERE ${args.where.join(' AND ')}` : ''
  const orderExpr =
    args.sortBy && args.sortMap[args.sortBy]
      ? `${args.sortMap[args.sortBy]} ${args.sortDir === 'ASC' ? 'ASC' : 'DESC'}`
      : args.defaultSort

  const [countRows] = await pool.query<RowDataPacket[]>(`${args.countSelect}${whereClause}`, args.params)
  const totalCount = countRows[0]?.total ?? 0

  const [rows] = await pool.query<RowDataPacket[]>(
    `${args.baseSelect}${whereClause} ORDER BY ${orderExpr} LIMIT ? OFFSET ?`,
    [...args.params, pageSize, offset],
  )

  return {
    items: rows as T[],
    totalCount,
    page,
    pageSize,
    totalPages: Math.ceil(totalCount / pageSize) || 1,
  }
}

export type { RowDataPacket, ResultSetHeader }
