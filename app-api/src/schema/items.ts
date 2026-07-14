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

  type Query {
    items(category: String): [Item!]!
  }

  type Mutation {
    createItem(input: ItemInput!): Item!
    updateItem(id: Int!, input: ItemInput!): Item
    deleteItem(id: Int!): Boolean!
  }
`
