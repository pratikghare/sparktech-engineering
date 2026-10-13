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

  type PartyPage {
    items: [Party!]!
    pageInfo: PageInfo!
  }

  type Query {
    parties(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
    ): PartyPage!
    partiesNextId: Int!
  }

  type Mutation {
    createParty(input: PartyInput!): Party!
    updateParty(id: Int!, input: PartyInput!): Party
    deleteParty(id: Int!): Boolean!
  }
`
