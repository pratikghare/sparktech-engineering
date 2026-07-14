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

// ── Sales ─────────────────────────────────────────────────────────────

export const SALES = gql`
  query Sales($fyYear: String, $search: String) {
    sales(fyYear: $fyYear, search: $search) {
      id billNo date partyName gstin hsnSac
      taxableAmount cgst sgst igst totalAmount gstRate fyYear
    }
  }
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
  query Purchases($fyYear: String, $search: String) {
    purchases(fyYear: $fyYear, search: $search) {
      id billNo date partyName gstin hsnSac
      taxableAmount cgst sgst igst totalAmount gstRate fyYear
    }
  }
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
  query LabourPayments($siteName: String) {
    labourPayments(siteName: $siteName) {
      id date labour noOfLabour work ratePerDay payment siteName
    }
  }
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
  query MaterialInward($siteName: String) {
    materialInward(siteName: $siteName) {
      id date partyName description qty unit rate payment siteName
    }
  }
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
  query SiteExpenses($siteName: String) {
    siteExpenses(siteName: $siteName) {
      id date partyName item qty payment gstInvoice siteName
    }
  }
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
  query OutwardChallans($partyName: String, $dateFrom: String, $dateTo: String) {
    outwardChallans(partyName: $partyName, dateFrom: $dateFrom, dateTo: $dateTo) {
      id challanNo date description qty thickness partyName
      inputWtPerPc totalWt rate total
    }
  }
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
  query Parties($search: String) {
    parties(search: $search) { id name gstin }
  }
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
  query Items($category: String) {
    items(category: $category) { id name category }
  }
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
  query Sites { sites { id name } }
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
  query GstRates {
    gstRates { id rate type cgstRate sgstRate igstRate }
  }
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
