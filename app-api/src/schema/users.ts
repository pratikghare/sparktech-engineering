export const usersTypeDefs = `#graphql
  type AppUser {
    email: String!
    employeeId: String!
    firstName: String!
    lastName: String!
    phone: String
    designation: String
    roleId: Int!
    roleName: String!
    status: String!
    lastLogin: String
  }

  type UserPage {
    items: [AppUser!]!
    pageInfo: PageInfo!
  }

  input CreateUserInput {
    firstName: String!
    lastName: String!
    email: String!
    phone: String
    designation: String
    roleId: Int!
    password: String!
  }

  input UpdateUserInput {
    firstName: String!
    lastName: String!
    phone: String
    designation: String
    roleId: Int!
    status: String!
  }

  type Query {
    users(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
    ): UserPage!
  }

  type Mutation {
    createUser(input: CreateUserInput!): AppUser!
    updateUser(email: String!, input: UpdateUserInput!): AppUser
    deleteUser(email: String!): Boolean!
  }
`
