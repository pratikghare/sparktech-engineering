import express, { type Router, type Response } from 'express'
import cors from 'cors'
import { verifyToken } from '../auth'
import {
  buildFlatXlsx, buildFlatCsv,
  buildBilledXlsx, buildBilledCsv,
  buildBilledByFyXlsx, buildBilledByFyCsv,
  type ColumnSpec, type BilledExportRecord,
} from './xlsxBuilder'
import { fetchAllSalesForExport } from '../resolvers/sales'
import { fetchAllPurchasesForExport } from '../resolvers/purchases'
import { fetchAllLabourForExport } from '../resolvers/labour'
import { fetchAllMaterialInwardForExport } from '../resolvers/materialInward'
import { fetchAllSiteExpensesForExport } from '../resolvers/siteExpenses'
import { fetchAllOutwardChallanForExport } from '../resolvers/outwardChallan'
import { fetchAllPartiesForExport } from '../resolvers/parties'
import { fetchAllItemsForExport } from '../resolvers/items'
import { fetchAllSitesForExport } from '../resolvers/sites'
import { fetchAllGstRatesForExport } from '../resolvers/gstRates'
import { fetchAllEmployeesForExport } from '../resolvers/employees'
import { fetchAllAttendanceForExport } from '../resolvers/attendance'
import { fetchAllLeaveRequestsForExport } from '../resolvers/leaveRequests'

const CORS_ORIGINS = ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:3000']

function parseSortDir(v: unknown): 'ASC' | 'DESC' | undefined {
  return v === 'ASC' || v === 'DESC' ? v : undefined
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.length ? v : undefined
}

async function sendXlsx(res: Response, fileName: string, buffer: Buffer) {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}.xlsx"`)
  res.send(buffer)
}

function sendCsv(res: Response, fileName: string, csv: string) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}.csv"`)
  res.send(csv)
}

function toBilledRecords(rows: any[]): BilledExportRecord[] {
  return rows.map(r => ({
    billNo: r.billNo, date: r.date, partyName: r.partyName, gstin: r.gstin ?? null,
    hsnSac: r.hsnSac ?? null, taxableAmount: r.taxableAmount ?? null, cgst: r.cgst ?? null,
    sgst: r.sgst ?? null, igst: r.igst ?? null, totalAmount: r.totalAmount ?? null,
    gstRate: r.gstRate ?? null, fyYear: r.fyYear,
  }))
}

async function handleBilledExport(
  res: Response,
  fetchAll: (args: any) => Promise<any[]>,
  args: { search?: string; sortBy?: string; sortDir?: 'ASC' | 'DESC'; fyYear?: string },
  fileName: string,
  entityLabel: string,
  format: 'xlsx' | 'csv',
  layout: 'flat' | 'by-fy',
) {
  const rows = await fetchAll(args)
  const records = toBilledRecords(rows)
  if (layout === 'by-fy') {
    if (format === 'xlsx') return sendXlsx(res, `${fileName}-by-fy`, await buildBilledByFyXlsx(records, entityLabel))
    return sendCsv(res, `${fileName}-by-fy`, buildBilledByFyCsv(records, entityLabel))
  }
  if (format === 'xlsx') return sendXlsx(res, fileName, await buildBilledXlsx(records))
  return sendCsv(res, fileName, buildBilledCsv(records))
}

async function handleFlatExport(
  res: Response,
  fetchAll: (args: any) => Promise<any[]>,
  args: Record<string, unknown>,
  columns: ColumnSpec[],
  fileName: string,
  format: 'xlsx' | 'csv',
) {
  const rows = await fetchAll(args)
  if (format === 'xlsx') return sendXlsx(res, fileName, await buildFlatXlsx(rows, columns))
  return sendCsv(res, fileName, buildFlatCsv(rows, columns))
}

const LABOUR_COLUMNS: ColumnSpec[] = [
  { key: 'date', label: 'Date' },
  { key: 'labour', label: 'Labour Type' },
  { key: 'noOfLabour', label: 'Count' },
  { key: 'work', label: 'Work Description' },
  { key: 'ratePerDay', label: 'Rate / Day' },
  { key: 'payment', label: 'Payment' },
  { key: 'siteName', label: 'Site' },
]

const MATERIAL_INWARD_COLUMNS: ColumnSpec[] = [
  { key: 'date', label: 'Date' },
  { key: 'partyName', label: 'Supplier' },
  { key: 'description', label: 'Material' },
  { key: 'qty', label: 'Qty' },
  { key: 'unit', label: 'Unit' },
  { key: 'rate', label: 'Rate' },
  { key: 'payment', label: 'Amount' },
  { key: 'siteName', label: 'Site' },
]

const SITE_EXPENSE_COLUMNS: ColumnSpec[] = [
  { key: 'date', label: 'Date' },
  { key: 'partyName', label: 'Party / Vendor' },
  { key: 'item', label: 'Item / Description' },
  { key: 'qty', label: 'Qty' },
  { key: 'payment', label: 'Amount' },
  { key: 'gstInvoice', label: 'GST Invoice' },
  { key: 'siteName', label: 'Site' },
]

const OUTWARD_CHALLAN_COLUMNS: ColumnSpec[] = [
  { key: 'challanNo', label: 'Challan No.' },
  { key: 'date', label: 'Date' },
  { key: 'description', label: 'Part Description' },
  { key: 'partyName', label: 'Party' },
  { key: 'thickness', label: 'Thickness' },
  { key: 'qty', label: 'Qty' },
  { key: 'inputWtPerPc', label: 'Wt/Pc' },
  { key: 'totalWt', label: 'Total Wt' },
  { key: 'rate', label: 'Rate' },
  { key: 'total', label: 'Total' },
]

const PARTY_COLUMNS: ColumnSpec[] = [
  { key: 'name', label: 'Party Name' },
  { key: 'gstin', label: 'GSTIN' },
]

const ITEM_COLUMNS: ColumnSpec[] = [
  { key: 'name', label: 'Item / Material' },
  { key: 'category', label: 'Category' },
]

const SITE_COLUMNS: ColumnSpec[] = [
  { key: 'name', label: 'Site Name' },
]

const GST_RATE_COLUMNS: ColumnSpec[] = [
  { key: 'rate', label: 'GST Rate' },
  { key: 'type', label: 'Type' },
  { key: 'cgstRate', label: 'CGST' },
  { key: 'sgstRate', label: 'SGST' },
  { key: 'igstRate', label: 'IGST' },
]

const EMPLOYEE_COLUMNS: ColumnSpec[] = [
  { key: 'id', label: 'Employee ID' },
  { key: 'firstName', label: 'First Name' },
  { key: 'lastName', label: 'Last Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'designation', label: 'Designation' },
  { key: 'siteName', label: 'Site' },
  { key: 'status', label: 'Status' },
]

const ATTENDANCE_COLUMNS: ColumnSpec[] = [
  { key: 'date', label: 'Date' },
  { key: 'employeeName', label: 'Employee' },
  { key: 'status', label: 'Status' },
  { key: 'remarks', label: 'Remarks' },
]

const LEAVE_REQUEST_COLUMNS: ColumnSpec[] = [
  { key: 'employeeName', label: 'Employee' },
  { key: 'leaveType', label: 'Leave Type' },
  { key: 'startDate', label: 'Start Date' },
  { key: 'endDate', label: 'End Date' },
  { key: 'days', label: 'Days' },
  { key: 'reason', label: 'Reason' },
  { key: 'status', label: 'Status' },
  { key: 'approvedBy', label: 'Approved By' },
]

export const exportRouter: Router = express.Router()

// Content-Disposition isn't in the default CORS-safelisted response headers, so the
// browser's fetch() can't read the server-chosen filename without this being exposed.
exportRouter.use(cors<cors.CorsRequest>({ origin: CORS_ORIGINS, exposedHeaders: ['Content-Disposition'] }))

exportRouter.use((req, res, next) => {
  const auth = req.headers.authorization ?? ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null
  const user = token ? verifyToken(token) : null
  if (!user) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }
  next()
})

function parseFormat(req: express.Request): 'xlsx' | 'csv' {
  return req.query.format === 'csv' ? 'csv' : 'xlsx'
}

function parseLayout(req: express.Request): 'flat' | 'by-fy' {
  return req.query.layout === 'by-fy' ? 'by-fy' : 'flat'
}

exportRouter.get('/sales', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir), fyYear: str(req.query.fyYear), dateFrom: str(req.query.dateFrom), dateTo: str(req.query.dateTo) }
  await handleBilledExport(res, fetchAllSalesForExport, args, 'sales', 'Sales', parseFormat(req), parseLayout(req))
})

exportRouter.get('/purchases', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir), fyYear: str(req.query.fyYear), dateFrom: str(req.query.dateFrom), dateTo: str(req.query.dateTo) }
  await handleBilledExport(res, fetchAllPurchasesForExport, args, 'purchases', 'Purchases', parseFormat(req), parseLayout(req))
})

exportRouter.get('/labour', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir), siteName: str(req.query.siteName), dateFrom: str(req.query.dateFrom), dateTo: str(req.query.dateTo) }
  await handleFlatExport(res, fetchAllLabourForExport, args, LABOUR_COLUMNS, 'labour-payments', parseFormat(req))
})

exportRouter.get('/material-inward', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir), siteName: str(req.query.siteName), dateFrom: str(req.query.dateFrom), dateTo: str(req.query.dateTo) }
  await handleFlatExport(res, fetchAllMaterialInwardForExport, args, MATERIAL_INWARD_COLUMNS, 'material-inward', parseFormat(req))
})

exportRouter.get('/site-expenses', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir), siteName: str(req.query.siteName), dateFrom: str(req.query.dateFrom), dateTo: str(req.query.dateTo) }
  await handleFlatExport(res, fetchAllSiteExpensesForExport, args, SITE_EXPENSE_COLUMNS, 'site-expenses', parseFormat(req))
})

exportRouter.get('/outward-challans', async (req, res) => {
  const args = {
    search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir),
    partyName: str(req.query.partyName), dateFrom: str(req.query.dateFrom), dateTo: str(req.query.dateTo),
  }
  await handleFlatExport(res, fetchAllOutwardChallanForExport, args, OUTWARD_CHALLAN_COLUMNS, 'outward-challans', parseFormat(req))
})

exportRouter.get('/parties', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir) }
  await handleFlatExport(res, fetchAllPartiesForExport, args, PARTY_COLUMNS, 'parties', parseFormat(req))
})

exportRouter.get('/items', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir), category: str(req.query.category) }
  await handleFlatExport(res, fetchAllItemsForExport, args, ITEM_COLUMNS, 'items', parseFormat(req))
})

exportRouter.get('/sites', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir) }
  await handleFlatExport(res, fetchAllSitesForExport, args, SITE_COLUMNS, 'sites', parseFormat(req))
})

exportRouter.get('/gst-rates', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir) }
  await handleFlatExport(res, fetchAllGstRatesForExport, args, GST_RATE_COLUMNS, 'gst-rates', parseFormat(req))
})

exportRouter.get('/employees', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir) }
  await handleFlatExport(res, fetchAllEmployeesForExport, args, EMPLOYEE_COLUMNS, 'employees', parseFormat(req))
})

exportRouter.get('/attendance', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir), dateFrom: str(req.query.dateFrom), dateTo: str(req.query.dateTo) }
  await handleFlatExport(res, fetchAllAttendanceForExport, args, ATTENDANCE_COLUMNS, 'attendance', parseFormat(req))
})

exportRouter.get('/leave-requests', async (req, res) => {
  const args = { search: str(req.query.search), sortBy: str(req.query.sortBy), sortDir: parseSortDir(req.query.sortDir), status: str(req.query.status), dateFrom: str(req.query.dateFrom), dateTo: str(req.query.dateTo) }
  await handleFlatExport(res, fetchAllLeaveRequestsForExport, args, LEAVE_REQUEST_COLUMNS, 'leave-requests', parseFormat(req))
})
