export const inwardChallanTypeDefs = `#graphql
  type InwardChallan {
    id: Int!
    challanNo: String!
    date: String!
    description: String!
    qty: Float
    unit: String!
    thickness: String!
    partyName: String!
  }

  input InwardChallanInput {
    challanNo: String!
    date: String!
    description: String!
    qty: Float
    unit: String!
    thickness: String!
    partyName: String!
  }

  type Query {
    inwardChallans(partyName: String): [InwardChallan!]!
  }

  type Mutation {
    createInwardChallan(input: InwardChallanInput!): InwardChallan!
    updateInwardChallan(id: Int!, input: InwardChallanInput!): InwardChallan
    deleteInwardChallan(id: Int!): Boolean!
    deleteInwardChallans(ids: [Int!]!): Boolean!
  }
`
