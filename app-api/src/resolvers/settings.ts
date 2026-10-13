import { pool } from '../db/pool'
import { RowDataPacket } from '../db/helpers'
import { logAudit } from '../db/audit'
import { requireAuth, type GqlContext } from '../auth'

const SELECT_SETTINGS = `
  SELECT company_name AS companyName, gstin, address, phone, email, updated_at AS updatedAt
  FROM settings WHERE id = 1
`

function mapRow(r: any) {
  return { ...r, updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : null }
}

export const settingsResolvers = {
  Query: {
    async companySettings(_: unknown, __: unknown, ctx: GqlContext) {
      requireAuth(ctx)
      const [rows] = await pool.query<RowDataPacket[]>(SELECT_SETTINGS)
      return mapRow(rows[0])
    },
  },

  Mutation: {
    async updateCompanySettings(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      await pool.query(
        `UPDATE settings SET company_name=?, gstin=?, address=?, phone=?, email=?, updated_by=? WHERE id = 1`,
        [input.companyName, input.gstin ?? null, input.address ?? null, input.phone ?? null, input.email ?? null, auth.email],
      )
      await logAudit(pool, { email: auth.email, action: 'UPDATE', entity: 'Settings', entityId: 1, detail: input.companyName })
      const [rows] = await pool.query<RowDataPacket[]>(SELECT_SETTINGS)
      return mapRow(rows[0])
    },
  },
}
