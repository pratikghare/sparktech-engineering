export const salesTypeDefs = `#graphql
  type Sale {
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

  input BillInput {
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

  type SalePage {
    items: [Sale!]!
    pageInfo: PageInfo!
  }

  type Query {
    sales(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
      fyYear: String
      dateFrom: String
      dateTo: String
    ): SalePage!
    salesFyYears: [String!]!
    salesNextId: Int!
    sale(id: Int!): Sale
  }

  type Mutation {
    createSale(input: BillInput!): Sale!
    updateSale(id: Int!, input: BillInput!): Sale
    deleteSale(id: Int!): Boolean!
    deleteSales(ids: [Int!]!): Boolean!
  }
`
