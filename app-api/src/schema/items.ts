export const itemsTypeDefs = `#graphql
  type Item {
    id: Int!
    name: String!
    category: String!
  }

  input ItemInput {
    name: String!
    category: String!
  }

  type ItemPage {
    items: [Item!]!
    pageInfo: PageInfo!
  }

  type Query {
    items(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
      category: String
    ): ItemPage!
    itemsNextId: Int!
  }

  type Mutation {
    createItem(input: ItemInput!): Item!
    updateItem(id: Int!, input: ItemInput!): Item
    deleteItem(id: Int!): Boolean!
  }
`
