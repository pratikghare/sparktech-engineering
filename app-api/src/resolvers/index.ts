import { mergeResolvers } from '@graphql-tools/merge'
import { authResolvers } from './auth'
import { salesResolvers } from './sales'
import { purchasesResolvers } from './purchases'
import { labourResolvers } from './labour'
import { materialInwardResolvers } from './materialInward'
import { siteExpensesResolvers } from './siteExpenses'
import { inwardChallanResolvers } from './inwardChallan'
import { outwardChallanResolvers } from './outwardChallan'
import { partiesResolvers } from './parties'
import { itemsResolvers } from './items'
import { sitesResolvers } from './sites'
import { gstRatesResolvers } from './gstRates'
import { dashboardResolvers } from './dashboard'
import { rolesResolvers } from './roles'
import { usersResolvers } from './users'
import { settingsResolvers } from './settings'
import { auditLogsResolvers } from './auditLogs'
import { employeesResolvers } from './employees'
import { attendanceResolvers } from './attendance'
import { leaveRequestsResolvers } from './leaveRequests'

export const resolvers = mergeResolvers([
  authResolvers,
  salesResolvers,
  purchasesResolvers,
  labourResolvers,
  materialInwardResolvers,
  siteExpensesResolvers,
  inwardChallanResolvers,
  outwardChallanResolvers,
  partiesResolvers,
  itemsResolvers,
  sitesResolvers,
  gstRatesResolvers,
  dashboardResolvers,
  rolesResolvers,
  usersResolvers,
  settingsResolvers,
  auditLogsResolvers,
  employeesResolvers,
  attendanceResolvers,
  leaveRequestsResolvers,
])
