import 'dotenv/config'
import { ApolloServer } from '@apollo/server'
import { expressMiddleware } from '@as-integrations/express5'
import express from 'express'
import cors from 'cors'
import { typeDefs } from './schema'
import { resolvers } from './resolvers'
import { verifyToken, type GqlContext } from './auth'
import { exportRouter } from './export/router'

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8877

async function main() {
  const app = express()

  // The one REST endpoint — everything else is GraphQL. Export routes are a
  // deliberate exception: binary file downloads with Content-Disposition
  // headers don't map cleanly onto a JSON GraphQL response.
  app.get('/health', (_req, res) => res.json({ status: 'ok' }))
  app.use('/export', exportRouter)

  const server = new ApolloServer<GqlContext>({ typeDefs, resolvers })
  await server.start()

  app.use(
    '/graphql',
    // Includes 5174/5175 since Vite silently falls back to the next free port
    // when 5173 is already taken by another dev-server instance.
    cors<cors.CorsRequest>({ origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:3000'] }),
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
    console.log(`GraphQL ready at http://localhost:${PORT}/graphql`)
  })
}

main().catch(console.error)
