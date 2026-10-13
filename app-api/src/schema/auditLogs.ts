export const auditLogsTypeDefs = `#graphql
  type AuditLog {
    id: Int!
    email: String!
    action: String!
    entity: String!
    entityId: String
    detail: String
    createdAt: String!
  }

  type AuditLogPage {
    items: [AuditLog!]!
    pageInfo: PageInfo!
  }

  type Query {
    auditLogs(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
      entity: String
      action: String
      dateFrom: String
      dateTo: String
    ): AuditLogPage!
    auditEntities: [String!]!
  }
`
