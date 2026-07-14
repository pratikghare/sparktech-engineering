export const outwardChallanTypeDefs = `#graphql
  type OutwardChallan {
    id: Int!
    challanNo: String!
    date: String!
    description: String!
    qty: Float
    thickness: String
    partyName: String!
    inputWtPerPc: Float
    totalWt: Float
    rate: Float
    total: Float
  }

  input OutwardChallanInput {
    date: String!
    description: String!
    qty: Float
    thickness: String
    partyName: String!
    inputWtPerPc: Float
    totalWt: Float
    rate: Float
    total: Float
  }

  type Query {
    outwardChallans(partyName: String, dateFrom: String, dateTo: String): [OutwardChallan!]!
  }

  type Mutation {
    createOutwardChallan(input: OutwardChallanInput!): OutwardChallan!
    updateOutwardChallan(id: Int!, input: OutwardChallanInput!): OutwardChallan
    deleteOutwardChallan(id: Int!): Boolean!
    deleteOutwardChallans(ids: [Int!]!): Boolean!
  }
`
