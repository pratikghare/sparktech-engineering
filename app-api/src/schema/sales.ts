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

  type Query {
    sales(fyYear: String, search: String): [Sale!]!
    sale(id: Int!): Sale
  }

  type Mutation {
    createSale(input: BillInput!): Sale!
    updateSale(id: Int!, input: BillInput!): Sale
    deleteSale(id: Int!): Boolean!
    deleteSales(ids: [Int!]!): Boolean!
  }
`
