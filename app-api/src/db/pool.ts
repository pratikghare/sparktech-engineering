import 'dotenv/config'

// Cloudflare D1 over its REST API. Exposes a mysql2-like `pool.query(sql, params)`
// returning `[rowsOrHeader, undefined]` so existing resolvers keep working.

const { CF_ACCOUNT_ID, CF_D1_DATABASE_ID, CF_D1_API_TOKEN } = process.env

export type RowDataPacket = Record<string, any>

export interface ResultSetHeader {
  insertId: number
  affectedRows: number
}

interface D1Response {
  success: boolean
  errors?: { code: number; message: string }[]
  result?: { results: RowDataPacket[]; success: boolean; meta: { last_row_id?: number; changes?: number } }[]
}

// Translate the handful of MySQL-only constructs the resolvers use into SQLite.
function translate(sql: string): string {
  let out = sql
    .replace(/\bNOW\(\)/gi, 'CURRENT_TIMESTAMP')
    .replace(/\bAS UNSIGNED\b/gi, 'AS INTEGER')
    .replace(/\bSUBSTRING\(/gi, 'SUBSTR(')
    // DATE_FORMAT(col, fmt) -> strftime(fmt, col)
    .replace(/DATE_FORMAT\(\s*([\w.]+)\s*,\s*('[^']*')\s*\)/gi, 'strftime($2, $1)')
  // CONCAT(a, b, ...) -> (a || b || ...)
  out = out.replace(/CONCAT\(([^()]*(?:\([^()]*\)[^()]*)*)\)/gi, (_m, args: string) => {
    const parts: string[] = []
    let depth = 0
    let quote = false
    let cur = ''
    for (const ch of args) {
      if (ch === "'") quote = !quote
      if (!quote && ch === '(') depth++
      if (!quote && ch === ')') depth--
      if (!quote && depth === 0 && ch === ',') {
        parts.push(cur.trim())
        cur = ''
      } else cur += ch
    }
    parts.push(cur.trim())
    return `(${parts.join(' || ')})`
  })
  return out
}

async function d1(body: object): Promise<NonNullable<D1Response['result']>> {
  if (!CF_ACCOUNT_ID || !CF_D1_DATABASE_ID || !CF_D1_API_TOKEN) {
    throw new Error('CF_ACCOUNT_ID, CF_D1_DATABASE_ID and CF_D1_API_TOKEN must be set')
  }
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/d1/database/${CF_D1_DATABASE_ID}/query`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${CF_D1_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const json = (await res.json()) as D1Response
  if (!json.success || !json.result) {
    throw new Error(`D1 error: ${json.errors?.map(e => e.message).join('; ') ?? res.statusText}`)
  }
  return json.result
}

const isRead = (sql: string) => /^\s*(SELECT|WITH|PRAGMA)\b/i.test(sql)

function toParams(params?: unknown[]): unknown[] {
  return (params ?? []).map(p => (p === undefined ? null : typeof p === 'boolean' ? (p ? 1 : 0) : p))
}

export const pool = {
  async query<T = RowDataPacket[] | ResultSetHeader>(sql: string, params?: unknown[]): Promise<[T, undefined]> {
    const [r] = await d1({ sql: translate(sql), params: toParams(params) })
    if (isRead(sql)) return [r.results as unknown as T, undefined]
    return [{ insertId: r.meta.last_row_id ?? 0, affectedRows: r.meta.changes ?? 0 } as unknown as T, undefined]
  },

  /** Run statements atomically (D1 batches execute as one transaction). */
  async batch(statements: { sql: string; params?: unknown[] }[]): Promise<void> {
    await d1({ batch: statements.map(s => ({ sql: translate(s.sql), params: toParams(s.params) })) })
  },
}

export type Pool = typeof pool
