export const sitesTypeDefs = `#graphql
  type Site {
    id: Int!
    name: String!
  }

  input SiteInput {
    name: String!
  }

  type Query {
    sites: [Site!]!
  }

  type Mutation {
    createSite(input: SiteInput!): Site!
    updateSite(id: Int!, input: SiteInput!): Site
    deleteSite(id: Int!): Boolean!
  }
`
