export const purchasesTypeDefs = `#graphql
  type Purchase {
    id: Int!
    billNo: String!
    date: String!
    partyName: String!
    gstin: String
    hsnSac: String
    taxableAmount: Float
    cgst: Float
    sgst: Float
    igst: Float
    totalAmount: Float
    gstRate: Float
    fyYear: String!
  }

  type PurchasePage {
    items: [Purchase!]!
    pageInfo: PageInfo!
  }

  type Query {
    purchases(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
      fyYear: String
      dateFrom: String
      dateTo: String
    ): PurchasePage!
    purchasesFyYears: [String!]!
    purchasesNextId: Int!
    purchase(id: Int!): Purchase
  }

  type Mutation {
    createPurchase(input: BillInput!): Purchase!
    updatePurchase(id: Int!, input: BillInput!): Purchase
    deletePurchase(id: Int!): Boolean!
    deletePurchases(ids: [Int!]!): Boolean!
  }
`
