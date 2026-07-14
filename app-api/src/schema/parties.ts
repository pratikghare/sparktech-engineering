export const partiesTypeDefs = `#graphql
  type Party {
    id: Int!
    name: String!
    gstin: String
  }

  input PartyInput {
    name: String!
    gstin: String
  }

  type Query {
    parties(search: String): [Party!]!
  }

  type Mutation {
    createParty(input: PartyInput!): Party!
    updateParty(id: Int!, input: PartyInput!): Party
    deleteParty(id: Int!): Boolean!
  }
`
