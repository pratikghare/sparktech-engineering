export const labourTypeDefs = `#graphql
  type Labour {
    id: Int!
    date: String!
    labour: String!
    noOfLabour: Int
    work: String
    ratePerDay: Float
    payment: Float
    siteName: String
  }

  input LabourInput {
    date: String!
    labour: String!
    noOfLabour: Int
    work: String
    ratePerDay: Float
    payment: Float
    siteName: String
  }

  type LabourPage {
    items: [Labour!]!
    pageInfo: PageInfo!
  }

  type Query {
    labourPayments(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
      siteName: String
      dateFrom: String
      dateTo: String
    ): LabourPage!
    labourNextId: Int!
    labourPayment(id: Int!): Labour
  }

  type Mutation {
    createLabour(input: LabourInput!): Labour!
    updateLabour(id: Int!, input: LabourInput!): Labour
    deleteLabour(id: Int!): Boolean!
    deleteLabours(ids: [Int!]!): Boolean!
  }
`
