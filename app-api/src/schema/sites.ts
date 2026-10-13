export const sitesTypeDefs = `#graphql
  type Site {
    id: Int!
    name: String!
  }

  input SiteInput {
    name: String!
  }

  type SitePage {
    items: [Site!]!
    pageInfo: PageInfo!
  }

  type Query {
    sites(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
    ): SitePage!
    sitesNextId: Int!
  }

  type Mutation {
    createSite(input: SiteInput!): Site!
    updateSite(id: Int!, input: SiteInput!): Site
    deleteSite(id: Int!): Boolean!
  }
`
