export const paginationTypeDefs = `#graphql
  type PageInfo {
    page: Int!
    pageSize: Int!
    totalCount: Int!
    totalPages: Int!
  }

  enum SortDirection {
    ASC
    DESC
  }
`
