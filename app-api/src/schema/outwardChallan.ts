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

  type OutwardChallanPage {
    items: [OutwardChallan!]!
    pageInfo: PageInfo!
  }

  type Query {
    outwardChallans(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
      partyName: String
      dateFrom: String
      dateTo: String
    ): OutwardChallanPage!
    outwardNextChallanNo: Int!
  }

  type Mutation {
    createOutwardChallan(input: OutwardChallanInput!): OutwardChallan!
    updateOutwardChallan(id: Int!, input: OutwardChallanInput!): OutwardChallan
    deleteOutwardChallan(id: Int!): Boolean!
    deleteOutwardChallans(ids: [Int!]!): Boolean!
  }
`
