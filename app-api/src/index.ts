import 'dotenv/config'
import { ApolloServer } from '@apollo/server'
import { expressMiddleware } from '@as-integrations/express5'
import express from 'express'
import cors from 'cors'
import { typeDefs } from './schema'
import { resolvers } from './resolvers'
import { verifyToken, type GqlContext } from './auth'
import { exportRouter } from './export/router'
import { pool } from './db/pool'
import { ALLOWED_ORIGINS } from './corsOrigin'

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8877

async function main() {
  const app = express()

  // The one REST endpoint — everything else is GraphQL. Export routes are a
  // deliberate exception: binary file downloads with Content-Disposition
  // headers don't map cleanly onto a JSON GraphQL response.
  app.get('/health', (_req, res) =>
    res.json({
      status: 'ok',
      configured: {
        d1: Boolean(process.env.CF_ACCOUNT_ID && process.env.CF_D1_DATABASE_ID && process.env.CF_D1_API_TOKEN),
        jwtSecret: Boolean(process.env.JWT_SECRET),
        corsOrigin: Boolean(process.env.CORS_ORIGIN),
      },
      uptimeSeconds: Math.round(process.uptime()),
    }),
  )

  // Cheapest possible liveness (no JSON, no DB) — point a frequent uptime monitor
  // here to keep a free-tier instance warm.
  app.get('/ping', (_req, res) => res.type('text/plain').send('ok'))

  // Readiness: a real round-trip to D1. Kept off /health so that stays instant.
  app.get('/health/db', async (_req, res) => {
    const started = Date.now()
    try {
      await pool.query('SELECT 1 AS ok')
      res.json({ status: 'ok', db: 'd1', latencyMs: Date.now() - started })
    } catch (err) {
      res.status(503).json({ status: 'error', db: 'd1', error: err instanceof Error ? err.message : String(err) })
    }
  })
  app.use('/export', exportRouter)

  const server = new ApolloServer<GqlContext>({ typeDefs, resolvers })
  await server.start()

  app.use(
    '/graphql',
    cors<cors.CorsRequest>({ origin: ALLOWED_ORIGINS }),
    express.json(),
    expressMiddleware(server, {
      context: async ({ req }) => {
        const auth = req.headers.authorization ?? ''
        const token = auth.startsWith('Bearer ') ? auth.slice(7) : null
        const user = token ? verifyToken(token) : null
        return { user }
      },
    }),
  )

  app.listen(PORT, () => {
    console.log(`Health check at http://localhost:${PORT}/health`)
    console.log(`GraphQL ready at http://localhost:${PORT}/graphql (POST only)`)
    console.log(`  GET  /ping       liveness`)
    console.log(`  GET  /health     readiness + config flags`)
    console.log(`  GET  /health/db  D1 reachability probe`)
  })
}

main().catch(console.error)
