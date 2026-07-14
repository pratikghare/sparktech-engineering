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

  type Query {
    materialInward(siteName: String): [MaterialInward!]!
  }

  type Mutation {
    createMaterialInward(input: MaterialInwardInput!): MaterialInward!
    updateMaterialInward(id: Int!, input: MaterialInwardInput!): MaterialInward
    deleteMaterialInward(id: Int!): Boolean!
    deleteMaterialInwards(ids: [Int!]!): Boolean!
  }
`
