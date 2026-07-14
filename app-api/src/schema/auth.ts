export const authTypeDefs = `#graphql
  type AuthUser {
    email: String!
    employeeId: String!
    name: String!
    role: String!
  }

  type AuthPayload {
    token: String!
    user: AuthUser!
  }

  type MyProfile {
    employeeId: String!
    firstName: String!
    lastName: String!
    email: String!
    phone: String
    designation: String
    siteName: String
    role: String!
    lastLogin: String
  }

  input UpdateMyProfileInput {
    firstName: String!
    lastName: String!
    phone: String
    designation: String
  }

  type Query {
    me: AuthUser
    myProfile: MyProfile
  }

  type Mutation {
    login(email: String!, password: String!): AuthPayload!
    updateMyProfile(input: UpdateMyProfileInput!): MyProfile!
    changePassword(currentPassword: String!, newPassword: String!): Boolean!
  }
`
