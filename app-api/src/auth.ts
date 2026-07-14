import jwt from 'jsonwebtoken'
import 'dotenv/config'

const SECRET = process.env.JWT_SECRET || 'sparktech-jwt-secret-dev'
const EXPIRES_IN = '7d'

export interface TokenPayload {
  email: string
  employeeId: string
  role: string
}

export interface GqlContext {
  user: TokenPayload | null
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, SECRET, { expiresIn: EXPIRES_IN })
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, SECRET) as TokenPayload
  } catch {
    return null
  }
}

export function requireAuth(ctx: GqlContext): TokenPayload {
  if (!ctx.user) throw new Error('Unauthorized')
  return ctx.user
}
