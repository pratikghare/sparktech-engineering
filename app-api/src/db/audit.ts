import type { Pool } from 'mysql2/promise'

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE'

interface LogAuditArgs {
  email: string
  action: AuditAction
  entity: string
  entityId?: string | number | null
  detail?: string | null
}

/** Fire-and-forget audit trail write. Never throws into the caller — a logging failure
 * must not fail the mutation it's describing. */
export async function logAudit(pool: Pool, { email, action, entity, entityId, detail }: LogAuditArgs): Promise<void> {
  try {
    await pool.query(
      'INSERT INTO audit_logs (email, action, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?)',
      [email, action, entity, entityId != null ? String(entityId) : null, detail ?? null],
    )
  } catch (err) {
    console.error('[audit] failed to write audit log:', err)
  }
}
