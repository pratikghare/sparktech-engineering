import bcrypt from 'bcryptjs'
import { pool } from '../db/pool'
import { RowDataPacket, ResultSetHeader } from '../db/helpers'
import { signToken, requireAuth, type GqlContext } from '../auth'

async function loadAuthUser(email: string) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT u.email, u.employee_id AS employeeId, u.password_hash AS passwordHash,
            CONCAT(e.first_name, ' ', e.last_name) AS name, r.name AS role
     FROM users u
     JOIN employees e ON e.id = u.employee_id
     JOIN roles r ON r.id = u.role_id
     WHERE u.email = ?
     LIMIT 1`,
    [email],
  )
  return rows[0] ?? null
}

async function loadMyProfile(employeeId: string) {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT e.id AS employeeId, e.first_name AS firstName, e.last_name AS lastName,
            e.phone, e.designation, s.name AS siteName,
            u.email, u.last_login AS lastLogin, r.name AS role
     FROM employees e
     JOIN users u ON u.employee_id = e.id
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN sites s ON s.id = e.site_id
     WHERE e.id = ?
     LIMIT 1`,
    [employeeId],
  )
  const row = rows[0]
  if (!row) return null
  return { ...row, lastLogin: row.lastLogin ? new Date(row.lastLogin).toISOString() : null }
}

export const authResolvers = {
  Query: {
    async me(_: unknown, __: unknown, ctx: GqlContext) {
      if (!ctx.user) return null
      const user = await loadAuthUser(ctx.user.email)
      if (!user) return null
      return { email: user.email, employeeId: user.employeeId, name: user.name, role: user.role }
    },
    async myProfile(_: unknown, __: unknown, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      return loadMyProfile(auth.employeeId)
    },
  },

  Mutation: {
    async login(_: unknown, { email, password }: { email: string; password: string }) {
      const user = await loadAuthUser(email)
      if (!user) throw new Error('Invalid credentials')
      const valid = await bcrypt.compare(password, user.passwordHash)
      if (!valid) throw new Error('Invalid credentials')
      const token = signToken({ email: user.email, employeeId: user.employeeId, role: user.role })
      await pool.query('UPDATE users SET last_login = NOW() WHERE email = ?', [user.email])
      return { token, user: { email: user.email, employeeId: user.employeeId, name: user.name, role: user.role } }
    },
    async updateMyProfile(_: unknown, { input }: { input: any }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      // designation is set by the organization (admin/HR), not self-editable — never written here.
      await pool.query<ResultSetHeader>(
        `UPDATE employees SET first_name=?, last_name=?, phone=?, updated_by=?
         WHERE id=?`,
        [input.firstName, input.lastName, input.phone ?? null, auth.email, auth.employeeId],
      )
      const profile = await loadMyProfile(auth.employeeId)
      if (!profile) throw new Error('Profile not found')
      return profile
    },
    async changePassword(_: unknown, { currentPassword, newPassword }: { currentPassword: string; newPassword: string }, ctx: GqlContext) {
      const auth = requireAuth(ctx)
      if (newPassword.length < 8) throw new Error('New password must be at least 8 characters')
      const [rows] = await pool.query<RowDataPacket[]>('SELECT password_hash AS passwordHash FROM users WHERE email = ?', [auth.email])
      const row = rows[0]
      if (!row) throw new Error('User not found')
      const valid = await bcrypt.compare(currentPassword, row.passwordHash)
      if (!valid) throw new Error('Current password is incorrect')
      const newHash = await bcrypt.hash(newPassword, 10)
      await pool.query<ResultSetHeader>(
        'UPDATE users SET password_hash=?, updated_by=? WHERE email=?',
        [newHash, auth.email, auth.email],
      )
      return true
    },
  },
}
