export const authTypeDefs = `#graphql
  type AuthUser {
    email: String!
    employeeId: String!
    name: String!
    role: String!
  }

  type AuthPayload {
    token: String!
    user: AuthUser!
  }

  type Query {
    me: AuthUser
  }

  type Mutation {
    login(email: String!, password: String!): AuthPayload!
  }
`
