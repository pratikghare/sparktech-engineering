import type { Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise'

export async function resolvePartyId(pool: Pool, partyName: string | null | undefined): Promise<number | null> {
  if (!partyName) return null
  const [rows] = await pool.query<RowDataPacket[]>('SELECT id FROM parties WHERE name = ? LIMIT 1', [partyName])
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

export type { RowDataPacket, ResultSetHeader }
