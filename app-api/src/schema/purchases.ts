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

  type Query {
    purchases(fyYear: String, search: String): [Purchase!]!
    purchase(id: Int!): Purchase
  }

  type Mutation {
    createPurchase(input: BillInput!): Purchase!
    updatePurchase(id: Int!, input: BillInput!): Purchase
    deletePurchase(id: Int!): Boolean!
    deletePurchases(ids: [Int!]!): Boolean!
  }
`
