import { mergeTypeDefs } from '@graphql-tools/merge'
import { paginationTypeDefs } from './pagination'
import { authTypeDefs } from './auth'
import { salesTypeDefs } from './sales'
import { purchasesTypeDefs } from './purchases'
import { labourTypeDefs } from './labour'
import { materialInwardTypeDefs } from './materialInward'
import { siteExpensesTypeDefs } from './siteExpenses'
import { inwardChallanTypeDefs } from './inwardChallan'
import { outwardChallanTypeDefs } from './outwardChallan'
import { partiesTypeDefs } from './parties'
import { itemsTypeDefs } from './items'
import { sitesTypeDefs } from './sites'
import { gstRatesTypeDefs } from './gstRates'
import { dashboardTypeDefs } from './dashboard'
import { rolesTypeDefs } from './roles'
import { usersTypeDefs } from './users'
import { settingsTypeDefs } from './settings'
import { auditLogsTypeDefs } from './auditLogs'
import { employeesTypeDefs } from './employees'
import { attendanceTypeDefs } from './attendance'
import { leaveRequestsTypeDefs } from './leaveRequests'

export const typeDefs = mergeTypeDefs([
  paginationTypeDefs,
  authTypeDefs,
  salesTypeDefs,
  purchasesTypeDefs,
  labourTypeDefs,
  materialInwardTypeDefs,
  siteExpensesTypeDefs,
  inwardChallanTypeDefs,
  outwardChallanTypeDefs,
  partiesTypeDefs,
  itemsTypeDefs,
  sitesTypeDefs,
  gstRatesTypeDefs,
  dashboardTypeDefs,
  rolesTypeDefs,
  usersTypeDefs,
  settingsTypeDefs,
  auditLogsTypeDefs,
  employeesTypeDefs,
  attendanceTypeDefs,
  leaveRequestsTypeDefs,
])
