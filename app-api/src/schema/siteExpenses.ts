export const siteExpensesTypeDefs = `#graphql
  type SiteExpense {
    id: Int!
    date: String!
    partyName: String
    item: String!
    qty: String
    payment: Float
    gstInvoice: String
    siteName: String
  }

  input SiteExpenseInput {
    date: String!
    partyName: String
    item: String!
    qty: String
    payment: Float
    gstInvoice: String
    siteName: String
  }

  type Query {
    siteExpenses(siteName: String): [SiteExpense!]!
  }

  type Mutation {
    createSiteExpense(input: SiteExpenseInput!): SiteExpense!
    updateSiteExpense(id: Int!, input: SiteExpenseInput!): SiteExpense
    deleteSiteExpense(id: Int!): Boolean!
    deleteSiteExpenses(ids: [Int!]!): Boolean!
  }
`
