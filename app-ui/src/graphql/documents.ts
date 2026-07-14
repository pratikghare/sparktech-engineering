import { gql } from '@apollo/client/core'

// ── Auth ─────────────────────────────────────────────────────────────

export const LOGIN = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user { email employeeId name role }
    }
  }
`

export const ME = gql`
  query Me {
    me { email employeeId name role }
  }
`

export const MY_PROFILE = gql`
  query MyProfile {
    myProfile {
      employeeId firstName lastName email phone designation siteName role lastLogin
    }
  }
`

export const UPDATE_MY_PROFILE = gql`
  mutation UpdateMyProfile($input: UpdateMyProfileInput!) {
    updateMyProfile(input: $input) {
      employeeId firstName lastName email phone designation siteName role lastLogin
    }
  }
`

export const CHANGE_PASSWORD = gql`
  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {
    changePassword(currentPassword: $currentPassword, newPassword: $newPassword)
  }
`

// ── Pagination ───────────────────────────────────────────────────────

export const PAGE_INFO_FIELDS = gql`
  fragment PageInfoFields on PageInfo {
    page pageSize totalCount totalPages
  }
`

// ── Sales ─────────────────────────────────────────────────────────────

export const SALES = gql`
  query Sales($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection, $fyYear: String, $dateFrom: String, $dateTo: String) {
    sales(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir, fyYear: $fyYear, dateFrom: $dateFrom, dateTo: $dateTo) {
      items {
        id billNo date partyName gstin hsnSac
        taxableAmount cgst sgst igst totalAmount gstRate fyYear
      }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const SALES_FY_YEARS = gql`
  query SalesFyYears { salesFyYears }
`

export const SALES_NEXT_ID = gql`
  query SalesNextId { salesNextId }
`

export const CREATE_SALE = gql`
  mutation CreateSale($input: BillInput!) {
    createSale(input: $input) {
      id billNo date partyName gstin hsnSac
      taxableAmount cgst sgst igst totalAmount gstRate fyYear
    }
  }
`

export const UPDATE_SALE = gql`
  mutation UpdateSale($id: Int!, $input: BillInput!) {
    updateSale(id: $id, input: $input) {
      id billNo date partyName gstin hsnSac
      taxableAmount cgst sgst igst totalAmount gstRate fyYear
    }
  }
`

export const DELETE_SALE = gql`
  mutation DeleteSale($id: Int!) { deleteSale(id: $id) }
`

export const DELETE_SALES = gql`
  mutation DeleteSales($ids: [Int!]!) { deleteSales(ids: $ids) }
`

// ── Purchases ─────────────────────────────────────────────────────────

export const PURCHASES = gql`
  query Purchases($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection, $fyYear: String, $dateFrom: String, $dateTo: String) {
    purchases(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir, fyYear: $fyYear, dateFrom: $dateFrom, dateTo: $dateTo) {
      items {
        id billNo date partyName gstin hsnSac
        taxableAmount cgst sgst igst totalAmount gstRate fyYear
      }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const PURCHASES_FY_YEARS = gql`
  query PurchasesFyYears { purchasesFyYears }
`

export const PURCHASES_NEXT_ID = gql`
  query PurchasesNextId { purchasesNextId }
`

export const CREATE_PURCHASE = gql`
  mutation CreatePurchase($input: BillInput!) {
    createPurchase(input: $input) {
      id billNo date partyName gstin hsnSac
      taxableAmount cgst sgst igst totalAmount gstRate fyYear
    }
  }
`

export const UPDATE_PURCHASE = gql`
  mutation UpdatePurchase($id: Int!, $input: BillInput!) {
    updatePurchase(id: $id, input: $input) {
      id billNo date partyName gstin hsnSac
      taxableAmount cgst sgst igst totalAmount gstRate fyYear
    }
  }
`

export const DELETE_PURCHASE = gql`
  mutation DeletePurchase($id: Int!) { deletePurchase(id: $id) }
`

export const DELETE_PURCHASES = gql`
  mutation DeletePurchases($ids: [Int!]!) { deletePurchases(ids: $ids) }
`

// ── Labour ────────────────────────────────────────────────────────────

export const LABOUR_PAYMENTS = gql`
  query LabourPayments($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection, $siteName: String, $dateFrom: String, $dateTo: String) {
    labourPayments(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir, siteName: $siteName, dateFrom: $dateFrom, dateTo: $dateTo) {
      items {
        id date labour noOfLabour work ratePerDay payment siteName
      }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const LABOUR_NEXT_ID = gql`
  query LabourNextId { labourNextId }
`

export const CREATE_LABOUR = gql`
  mutation CreateLabour($input: LabourInput!) {
    createLabour(input: $input) {
      id date labour noOfLabour work ratePerDay payment siteName
    }
  }
`

export const UPDATE_LABOUR = gql`
  mutation UpdateLabour($id: Int!, $input: LabourInput!) {
    updateLabour(id: $id, input: $input) {
      id date labour noOfLabour work ratePerDay payment siteName
    }
  }
`

export const DELETE_LABOUR = gql`
  mutation DeleteLabour($id: Int!) { deleteLabour(id: $id) }
`

export const DELETE_LABOURS = gql`
  mutation DeleteLabours($ids: [Int!]!) { deleteLabours(ids: $ids) }
`

// ── Material Inward ───────────────────────────────────────────────────

export const MATERIAL_INWARD = gql`
  query MaterialInward($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection, $siteName: String, $dateFrom: String, $dateTo: String) {
    materialInward(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir, siteName: $siteName, dateFrom: $dateFrom, dateTo: $dateTo) {
      items {
        id date partyName description qty unit rate payment siteName
      }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const MATERIAL_INWARD_NEXT_ID = gql`
  query MaterialInwardNextId { materialInwardNextId }
`

export const CREATE_MATERIAL_INWARD = gql`
  mutation CreateMaterialInward($input: MaterialInwardInput!) {
    createMaterialInward(input: $input) {
      id date partyName description qty unit rate payment siteName
    }
  }
`

export const UPDATE_MATERIAL_INWARD = gql`
  mutation UpdateMaterialInward($id: Int!, $input: MaterialInwardInput!) {
    updateMaterialInward(id: $id, input: $input) {
      id date partyName description qty unit rate payment siteName
    }
  }
`

export const DELETE_MATERIAL_INWARD = gql`
  mutation DeleteMaterialInward($id: Int!) { deleteMaterialInward(id: $id) }
`

export const DELETE_MATERIAL_INWARDS = gql`
  mutation DeleteMaterialInwards($ids: [Int!]!) { deleteMaterialInwards(ids: $ids) }
`

// ── Site Expenses ─────────────────────────────────────────────────────

export const SITE_EXPENSES = gql`
  query SiteExpenses($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection, $siteName: String, $dateFrom: String, $dateTo: String) {
    siteExpenses(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir, siteName: $siteName, dateFrom: $dateFrom, dateTo: $dateTo) {
      items {
        id date partyName item qty payment gstInvoice siteName
      }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const SITE_EXPENSES_NEXT_ID = gql`
  query SiteExpensesNextId { siteExpensesNextId }
`

export const CREATE_SITE_EXPENSE = gql`
  mutation CreateSiteExpense($input: SiteExpenseInput!) {
    createSiteExpense(input: $input) {
      id date partyName item qty payment gstInvoice siteName
    }
  }
`

export const UPDATE_SITE_EXPENSE = gql`
  mutation UpdateSiteExpense($id: Int!, $input: SiteExpenseInput!) {
    updateSiteExpense(id: $id, input: $input) {
      id date partyName item qty payment gstInvoice siteName
    }
  }
`

export const DELETE_SITE_EXPENSE = gql`
  mutation DeleteSiteExpense($id: Int!) { deleteSiteExpense(id: $id) }
`

export const DELETE_SITE_EXPENSES = gql`
  mutation DeleteSiteExpenses($ids: [Int!]!) { deleteSiteExpenses(ids: $ids) }
`

// ── Inward Challan ────────────────────────────────────────────────────

export const INWARD_CHALLANS = gql`
  query InwardChallans($partyName: String) {
    inwardChallans(partyName: $partyName) {
      id challanNo date description qty unit thickness partyName
    }
  }
`

export const CREATE_INWARD_CHALLAN = gql`
  mutation CreateInwardChallan($input: InwardChallanInput!) {
    createInwardChallan(input: $input) {
      id challanNo date description qty unit thickness partyName
    }
  }
`

export const UPDATE_INWARD_CHALLAN = gql`
  mutation UpdateInwardChallan($id: Int!, $input: InwardChallanInput!) {
    updateInwardChallan(id: $id, input: $input) {
      id challanNo date description qty unit thickness partyName
    }
  }
`

export const DELETE_INWARD_CHALLAN = gql`
  mutation DeleteInwardChallan($id: Int!) { deleteInwardChallan(id: $id) }
`

export const DELETE_INWARD_CHALLANS = gql`
  mutation DeleteInwardChallans($ids: [Int!]!) { deleteInwardChallans(ids: $ids) }
`

// ── Outward Challan ───────────────────────────────────────────────────

export const OUTWARD_CHALLANS = gql`
  query OutwardChallans(
    $page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection,
    $partyName: String, $dateFrom: String, $dateTo: String,
  ) {
    outwardChallans(
      page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir,
      partyName: $partyName, dateFrom: $dateFrom, dateTo: $dateTo,
    ) {
      items {
        id challanNo date description qty thickness partyName
        inputWtPerPc totalWt rate total
      }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const OUTWARD_NEXT_CHALLAN_NO = gql`
  query OutwardNextChallanNo { outwardNextChallanNo }
`

export const CREATE_OUTWARD_CHALLAN = gql`
  mutation CreateOutwardChallan($input: OutwardChallanInput!) {
    createOutwardChallan(input: $input) {
      id challanNo date description qty thickness partyName
      inputWtPerPc totalWt rate total
    }
  }
`

export const UPDATE_OUTWARD_CHALLAN = gql`
  mutation UpdateOutwardChallan($id: Int!, $input: OutwardChallanInput!) {
    updateOutwardChallan(id: $id, input: $input) {
      id challanNo date description qty thickness partyName
      inputWtPerPc totalWt rate total
    }
  }
`

export const DELETE_OUTWARD_CHALLAN = gql`
  mutation DeleteOutwardChallan($id: Int!) { deleteOutwardChallan(id: $id) }
`

export const DELETE_OUTWARD_CHALLANS = gql`
  mutation DeleteOutwardChallans($ids: [Int!]!) { deleteOutwardChallans(ids: $ids) }
`

// ── Parties ───────────────────────────────────────────────────────────

export const PARTIES = gql`
  query Parties($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection) {
    parties(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir) {
      items { id name gstin }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const PARTIES_NEXT_ID = gql`
  query PartiesNextId { partiesNextId }
`

export const CREATE_PARTY = gql`
  mutation CreateParty($input: PartyInput!) {
    createParty(input: $input) { id name gstin }
  }
`

export const UPDATE_PARTY = gql`
  mutation UpdateParty($id: Int!, $input: PartyInput!) {
    updateParty(id: $id, input: $input) { id name gstin }
  }
`

export const DELETE_PARTY = gql`
  mutation DeleteParty($id: Int!) { deleteParty(id: $id) }
`

// ── Items ─────────────────────────────────────────────────────────────

export const ITEMS = gql`
  query Items($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection, $category: String) {
    items(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir, category: $category) {
      items { id name category }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const ITEMS_NEXT_ID = gql`
  query ItemsNextId { itemsNextId }
`

export const CREATE_ITEM = gql`
  mutation CreateItem($input: ItemInput!) {
    createItem(input: $input) { id name category }
  }
`

export const UPDATE_ITEM = gql`
  mutation UpdateItem($id: Int!, $input: ItemInput!) {
    updateItem(id: $id, input: $input) { id name category }
  }
`

export const DELETE_ITEM = gql`
  mutation DeleteItem($id: Int!) { deleteItem(id: $id) }
`

// ── Sites ─────────────────────────────────────────────────────────────

export const SITES = gql`
  query Sites($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection) {
    sites(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir) {
      items { id name }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const SITES_NEXT_ID = gql`
  query SitesNextId { sitesNextId }
`

export const CREATE_SITE = gql`
  mutation CreateSite($input: SiteInput!) {
    createSite(input: $input) { id name }
  }
`

export const UPDATE_SITE = gql`
  mutation UpdateSite($id: Int!, $input: SiteInput!) {
    updateSite(id: $id, input: $input) { id name }
  }
`

export const DELETE_SITE = gql`
  mutation DeleteSite($id: Int!) { deleteSite(id: $id) }
`

// ── GST Rates ─────────────────────────────────────────────────────────

export const GST_RATES = gql`
  query GstRates($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection) {
    gstRates(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir) {
      items { id rate type cgstRate sgstRate igstRate }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const GST_RATES_NEXT_ID = gql`
  query GstRatesNextId { gstRatesNextId }
`

export const CREATE_GST_RATE = gql`
  mutation CreateGstRate($input: GstRateInput!) {
    createGstRate(input: $input) { id rate type cgstRate sgstRate igstRate }
  }
`

export const UPDATE_GST_RATE = gql`
  mutation UpdateGstRate($id: Int!, $input: GstRateInput!) {
    updateGstRate(id: $id, input: $input) { id rate type cgstRate sgstRate igstRate }
  }
`

export const DELETE_GST_RATE = gql`
  mutation DeleteGstRate($id: Int!) { deleteGstRate(id: $id) }
`

// ── Dashboard ─────────────────────────────────────────────────────────

export const DASHBOARD_STATS = gql`
  query DashboardStats {
    dashboardStats {
      totalSales totalPurchases totalLabour totalMaterial
      totalSiteExpenses totalExpenses netPL
      salesCount purchasesCount totalChallans
    }
    monthlyFigures(last: 15) { month sales purchases }
    fyFigures { fy sales purchases }
    topCustomers(limit: 5) { partyName total count }
  }
`

// ── Administration: Roles ──────────────────────────────────────────────

export const ROLES = gql`
  query Roles($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection) {
    roles(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir) {
      items { id name description status userCount permissions { code name } }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const ROLES_NEXT_ID = gql`
  query RolesNextId { rolesNextId }
`

export const ALL_PERMISSIONS = gql`
  query AllPermissions { allPermissions { code name } }
`

export const CREATE_ROLE = gql`
  mutation CreateRole($input: RoleInput!) {
    createRole(input: $input) { id name description status userCount permissions { code name } }
  }
`

export const UPDATE_ROLE = gql`
  mutation UpdateRole($id: Int!, $input: RoleInput!) {
    updateRole(id: $id, input: $input) { id name description status userCount permissions { code name } }
  }
`

export const DELETE_ROLE = gql`
  mutation DeleteRole($id: Int!) { deleteRole(id: $id) }
`

export const SET_ROLE_PERMISSIONS = gql`
  mutation SetRolePermissions($roleId: Int!, $codes: [String!]!) {
    setRolePermissions(roleId: $roleId, codes: $codes) { id permissions { code name } }
  }
`

// ── Administration: Users ──────────────────────────────────────────────

export const USERS = gql`
  query Users($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection) {
    users(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir) {
      items {
        email employeeId firstName lastName phone designation roleId roleName status lastLogin
      }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const CREATE_USER = gql`
  mutation CreateUser($input: CreateUserInput!) {
    createUser(input: $input) {
      email employeeId firstName lastName phone designation roleId roleName status lastLogin
    }
  }
`

export const UPDATE_USER = gql`
  mutation UpdateUser($email: String!, $input: UpdateUserInput!) {
    updateUser(email: $email, input: $input) {
      email employeeId firstName lastName phone designation roleId roleName status lastLogin
    }
  }
`

export const DELETE_USER = gql`
  mutation DeleteUser($email: String!) { deleteUser(email: $email) }
`

// ── Administration: Settings ───────────────────────────────────────────

export const COMPANY_SETTINGS = gql`
  query CompanySettings {
    companySettings { companyName gstin address phone email updatedAt }
  }
`

export const UPDATE_COMPANY_SETTINGS = gql`
  mutation UpdateCompanySettings($input: UpdateCompanySettingsInput!) {
    updateCompanySettings(input: $input) { companyName gstin address phone email updatedAt }
  }
`

// ── Administration: Audit Logs ──────────────────────────────────────────

export const AUDIT_LOGS = gql`
  query AuditLogs(
    $page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection,
    $entity: String, $action: String, $dateFrom: String, $dateTo: String,
  ) {
    auditLogs(
      page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir,
      entity: $entity, action: $action, dateFrom: $dateFrom, dateTo: $dateTo,
    ) {
      items { id email action entity entityId detail createdAt }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const AUDIT_ENTITIES = gql`
  query AuditEntities { auditEntities }
`

// ── Workforce: Employees ─────────────────────────────────────────────────

export const EMPLOYEES = gql`
  query Employees($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection) {
    employees(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir) {
      items { id firstName lastName email phone designation siteName status }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const EMPLOYEES_NEXT_ID = gql`
  query EmployeesNextId { employeesNextId }
`

export const CREATE_EMPLOYEE = gql`
  mutation CreateEmployee($input: EmployeeInput!) {
    createEmployee(input: $input) { id firstName lastName email phone designation siteName status }
  }
`

export const UPDATE_EMPLOYEE = gql`
  mutation UpdateEmployee($id: String!, $input: EmployeeInput!) {
    updateEmployee(id: $id, input: $input) { id firstName lastName email phone designation siteName status }
  }
`

export const DELETE_EMPLOYEE = gql`
  mutation DeleteEmployee($id: String!) { deleteEmployee(id: $id) }
`

// ── Workforce: Attendance ────────────────────────────────────────────────

export const ATTENDANCE = gql`
  query Attendance($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection, $dateFrom: String, $dateTo: String) {
    attendance(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir, dateFrom: $dateFrom, dateTo: $dateTo) {
      items { id employeeId employeeName date status remarks }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const CREATE_ATTENDANCE = gql`
  mutation CreateAttendance($input: AttendanceInput!) {
    createAttendance(input: $input) { id employeeId employeeName date status remarks }
  }
`

export const UPDATE_ATTENDANCE = gql`
  mutation UpdateAttendance($id: Int!, $input: AttendanceInput!) {
    updateAttendance(id: $id, input: $input) { id employeeId employeeName date status remarks }
  }
`

export const DELETE_ATTENDANCE = gql`
  mutation DeleteAttendance($id: Int!) { deleteAttendance(id: $id) }
`

export const DELETE_ATTENDANCES = gql`
  mutation DeleteAttendances($ids: [Int!]!) { deleteAttendances(ids: $ids) }
`

// ── Workforce: Leave ──────────────────────────────────────────────────────

export const LEAVE_REQUESTS = gql`
  query LeaveRequests($page: Int, $pageSize: Int, $search: String, $sortBy: String, $sortDir: SortDirection, $status: String, $dateFrom: String, $dateTo: String) {
    leaveRequests(page: $page, pageSize: $pageSize, search: $search, sortBy: $sortBy, sortDir: $sortDir, status: $status, dateFrom: $dateFrom, dateTo: $dateTo) {
      items { id employeeId employeeName leaveType startDate endDate days reason status approvedBy approvedAt remarks }
      pageInfo { ...PageInfoFields }
    }
  }
  ${PAGE_INFO_FIELDS}
`

export const LEAVE_BALANCES = gql`
  query LeaveBalances($employeeId: String) {
    leaveBalances(employeeId: $employeeId) { leaveType allocated used remaining }
  }
`

export const PENDING_LEAVE_COUNT = gql`
  query PendingLeaveCount { pendingLeaveCount }
`

export const CREATE_LEAVE_REQUEST = gql`
  mutation CreateLeaveRequest($input: LeaveRequestInput!) {
    createLeaveRequest(input: $input) { id employeeId employeeName leaveType startDate endDate days reason status approvedBy approvedAt remarks }
  }
`

export const UPDATE_LEAVE_REQUEST = gql`
  mutation UpdateLeaveRequest($id: Int!, $input: LeaveRequestInput!) {
    updateLeaveRequest(id: $id, input: $input) { id employeeId employeeName leaveType startDate endDate days reason status approvedBy approvedAt remarks }
  }
`

export const DELETE_LEAVE_REQUEST = gql`
  mutation DeleteLeaveRequest($id: Int!) { deleteLeaveRequest(id: $id) }
`

export const APPROVE_LEAVE_REQUEST = gql`
  mutation ApproveLeaveRequest($id: Int!, $remarks: String) {
    approveLeaveRequest(id: $id, remarks: $remarks) { id status approvedBy approvedAt remarks }
  }
`

export const REJECT_LEAVE_REQUEST = gql`
  mutation RejectLeaveRequest($id: Int!, $remarks: String) {
    rejectLeaveRequest(id: $id, remarks: $remarks) { id status approvedBy approvedAt remarks }
  }
`

export const CANCEL_LEAVE_REQUEST = gql`
  mutation CancelLeaveRequest($id: Int!) {
    cancelLeaveRequest(id: $id) { id status }
  }
`
