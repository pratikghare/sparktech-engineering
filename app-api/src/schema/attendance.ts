export const attendanceTypeDefs = `#graphql
  type Attendance {
    id: Int!
    employeeId: String!
    employeeName: String!
    date: String!
    status: String!
    remarks: String
  }

  input AttendanceInput {
    employeeId: String!
    date: String!
    status: String!
    remarks: String
  }

  type AttendancePage {
    items: [Attendance!]!
    pageInfo: PageInfo!
  }

  type Query {
    attendance(
      page: Int = 1
      pageSize: Int = 20
      search: String
      sortBy: String
      sortDir: SortDirection = DESC
      dateFrom: String
      dateTo: String
    ): AttendancePage!
  }

  type Mutation {
    createAttendance(input: AttendanceInput!): Attendance!
    updateAttendance(id: Int!, input: AttendanceInput!): Attendance
    deleteAttendance(id: Int!): Boolean!
    deleteAttendances(ids: [Int!]!): Boolean!
  }
`
