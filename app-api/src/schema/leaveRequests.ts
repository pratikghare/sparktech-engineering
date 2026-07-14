export const leaveRequestsTypeDefs = `#graphql
  type LeaveRequest {
    id: Int!
    employeeId: String!
    employeeName: String!
    leaveType: String!
    startDate: String!
    endDate: String!
    days: Int!
    reason: String
    status: String!
    approvedBy: String
    approvedAt: String
    remarks: String
  }

  input LeaveRequestInput {
    employeeId: String!
    leaveType: String!
    startDate: String!
    endDate: String!
    reason: String
  }

  type LeaveRequestPage {
    items: [LeaveRequest!]!
    pageInfo: PageInfo!
  }

  type LeaveBalanceEntry {
    leaveType: String!
    allocated: Int!
    used: Int!
    remaining: Int!
  }

  type Query {
    leaveRequests(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
      status: String
      dateFrom: String
      dateTo: String
    ): LeaveRequestPage!
    leaveBalances(employeeId: String): [LeaveBalanceEntry!]!
    pendingLeaveCount: Int!
  }

  type Mutation {
    createLeaveRequest(input: LeaveRequestInput!): LeaveRequest!
    updateLeaveRequest(id: Int!, input: LeaveRequestInput!): LeaveRequest
    deleteLeaveRequest(id: Int!): Boolean!
    approveLeaveRequest(id: Int!, remarks: String): LeaveRequest
    rejectLeaveRequest(id: Int!, remarks: String): LeaveRequest
    cancelLeaveRequest(id: Int!): LeaveRequest
  }
`
