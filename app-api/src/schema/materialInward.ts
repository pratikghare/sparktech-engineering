export const materialInwardTypeDefs = `#graphql
  type MaterialInward {
    id: Int!
    date: String!
    partyName: String
    description: String!
    qty: Float
    unit: String
    rate: Float
    payment: Float
    siteName: String
  }

  input MaterialInwardInput {
    date: String!
    partyName: String
    description: String!
    qty: Float
    unit: String
    rate: Float
    payment: Float
    siteName: String
  }

  type MaterialInwardPage {
    items: [MaterialInward!]!
    pageInfo: PageInfo!
  }

  type Query {
    materialInward(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
      siteName: String
      dateFrom: String
      dateTo: String
    ): MaterialInwardPage!
    materialInwardNextId: Int!
  }

  type Mutation {
    createMaterialInward(input: MaterialInwardInput!): MaterialInward!
    updateMaterialInward(id: Int!, input: MaterialInwardInput!): MaterialInward
    deleteMaterialInward(id: Int!): Boolean!
    deleteMaterialInwards(ids: [Int!]!): Boolean!
  }
`
