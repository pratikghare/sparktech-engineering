export const settingsTypeDefs = `#graphql
  type CompanySettings {
    companyName: String!
    gstin: String
    address: String
    phone: String
    email: String
    updatedAt: String
  }

  input UpdateCompanySettingsInput {
    companyName: String!
    gstin: String
    address: String
    phone: String
    email: String
  }

  type Query {
    companySettings: CompanySettings!
  }

  type Mutation {
    updateCompanySettings(input: UpdateCompanySettingsInput!): CompanySettings!
  }
`
