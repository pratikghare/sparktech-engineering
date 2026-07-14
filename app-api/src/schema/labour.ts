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

  type Query {
    labourPayments(siteName: String): [Labour!]!
    labourPayment(id: Int!): Labour
  }

  type Mutation {
    createLabour(input: LabourInput!): Labour!
    updateLabour(id: Int!, input: LabourInput!): Labour
    deleteLabour(id: Int!): Boolean!
    deleteLabours(ids: [Int!]!): Boolean!
  }
`
