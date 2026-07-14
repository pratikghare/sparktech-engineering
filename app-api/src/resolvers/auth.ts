import bcrypt from 'bcryptjs'
import { pool } from '../db/pool'
import { RowDataPacket } from '../db/helpers'
import { signToken, type GqlContext } from '../auth'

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

export const authResolvers = {
  Query: {
    async me(_: unknown, __: unknown, ctx: GqlContext) {
      if (!ctx.user) return null
      const user = await loadAuthUser(ctx.user.email)
      if (!user) return null
      return { email: user.email, employeeId: user.employeeId, name: user.name, role: user.role }
    },
  },

  Mutation: {
    async login(_: unknown, { email, password }: { email: string; password: string }) {
      const user = await loadAuthUser(email)
      if (!user) throw new Error('Invalid credentials')
      const valid = await bcrypt.compare(password, user.passwordHash)
      if (!valid) throw new Error('Invalid credentials')
      const token = signToken({ email: user.email, employeeId: user.employeeId, role: user.role })
      return { token, user: { email: user.email, employeeId: user.employeeId, name: user.name, role: user.role } }
    },
  },
}
