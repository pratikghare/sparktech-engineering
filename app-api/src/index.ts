import 'dotenv/config'
import { ApolloServer } from '@apollo/server'
import { expressMiddleware } from '@as-integrations/express5'
import express from 'express'
import cors from 'cors'
import { typeDefs } from './schema'
import { resolvers } from './resolvers'
import { verifyToken, type GqlContext } from './auth'
import { exportRouter } from './export/router'
import { ALLOWED_ORIGINS } from './corsOrigin'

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
    console.log(`GraphQL ready at http://localhost:${PORT}/graphql`)
  })
}

main().catch(console.error)
