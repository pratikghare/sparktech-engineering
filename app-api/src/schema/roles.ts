export const rolesTypeDefs = `#graphql
  type Permission {
    code: String!
    name: String!
  }

  type Role {
    id: Int!
    name: String!
    description: String
    status: String!
    userCount: Int!
    permissions: [Permission!]!
  }

  type RolePage {
    items: [Role!]!
    pageInfo: PageInfo!
  }

  input RoleInput {
    name: String!
    description: String
    status: String
  }

  type Query {
    roles(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
    ): RolePage!
    rolesNextId: Int!
    allPermissions: [Permission!]!
  }

  type Mutation {
    createRole(input: RoleInput!): Role!
    updateRole(id: Int!, input: RoleInput!): Role
    deleteRole(id: Int!): Boolean!
    setRolePermissions(roleId: Int!, codes: [String!]!): Role!
  }
`
