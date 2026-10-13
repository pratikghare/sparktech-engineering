export const employeesTypeDefs = `#graphql
  type Employee {
    id: String!
    firstName: String!
    lastName: String!
    email: String
    phone: String
    designation: String
    siteName: String
    status: String!
  }

  input EmployeeInput {
    firstName: String!
    lastName: String!
    email: String
    phone: String
    designation: String
    siteName: String
    status: String
  }

  type EmployeePage {
    items: [Employee!]!
    pageInfo: PageInfo!
  }

  type Query {
    employees(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
    ): EmployeePage!
    employeesNextId: String!
  }

  type Mutation {
    createEmployee(input: EmployeeInput!): Employee!
    updateEmployee(id: String!, input: EmployeeInput!): Employee
    deleteEmployee(id: String!): Boolean!
  }
`
