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

  type Query {
    gstRates: [GstRate!]!
  }

  type Mutation {
    createGstRate(input: GstRateInput!): GstRate!
    updateGstRate(id: Int!, input: GstRateInput!): GstRate
    deleteGstRate(id: Int!): Boolean!
  }
`
