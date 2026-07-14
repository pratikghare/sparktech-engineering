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

  type SiteExpensePage {
    items: [SiteExpense!]!
    pageInfo: PageInfo!
  }

  type Query {
    siteExpenses(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
      siteName: String
      dateFrom: String
      dateTo: String
    ): SiteExpensePage!
    siteExpensesNextId: Int!
  }

  type Mutation {
    createSiteExpense(input: SiteExpenseInput!): SiteExpense!
    updateSiteExpense(id: Int!, input: SiteExpenseInput!): SiteExpense
    deleteSiteExpense(id: Int!): Boolean!
    deleteSiteExpenses(ids: [Int!]!): Boolean!
  }
`
