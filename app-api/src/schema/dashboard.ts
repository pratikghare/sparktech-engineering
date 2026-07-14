export const dashboardTypeDefs = `#graphql
  type DashboardStats {
    totalSales: Float!
    totalPurchases: Float!
    totalLabour: Float!
    totalMaterial: Float!
    totalSiteExpenses: Float!
    totalExpenses: Float!
    netPL: Float!
    salesCount: Int!
    purchasesCount: Int!
    totalChallans: Int!
  }

  type MonthlyFigure {
    month: String!
    sales: Float!
    purchases: Float!
  }

  type FYFigure {
    fy: String!
    sales: Float!
    purchases: Float!
  }

  type TopCustomer {
    partyName: String!
    total: Float!
    count: Int!
  }

  type Query {
    dashboardStats: DashboardStats!
    monthlyFigures(last: Int): [MonthlyFigure!]!
    fyFigures: [FYFigure!]!
    topCustomers(limit: Int): [TopCustomer!]!
  }
`
