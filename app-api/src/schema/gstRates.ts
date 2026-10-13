export const gstRatesTypeDefs = `#graphql
  type GstRate {
    id: Int!
    rate: Int!
    type: String!
    cgstRate: Float
    sgstRate: Float
    igstRate: Float
  }

  input GstRateInput {
    rate: Int!
    type: String!
    cgstRate: Float
    sgstRate: Float
    igstRate: Float
  }

  type GstRatePage {
    items: [GstRate!]!
    pageInfo: PageInfo!
  }

  type Query {
    gstRates(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
    ): GstRatePage!
    gstRatesNextId: Int!
  }

  type Mutation {
    createGstRate(input: GstRateInput!): GstRate!
    updateGstRate(id: Int!, input: GstRateInput!): GstRate
    deleteGstRate(id: Int!): Boolean!
  }
`
