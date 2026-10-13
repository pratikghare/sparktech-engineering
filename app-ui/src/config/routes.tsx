import { lazy } from 'react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const routeComponents: Record<string, React.LazyExoticComponent<any>> = {
  '/': lazy(() => import('@/pages/dashboard')),
  '/profile': lazy(() => import('@/pages/profile/userProfile')),
  '/operations/inward': lazy(() => import('@/pages/operations/inward')),
  '/operations/outward': lazy(() => import('@/pages/operations/outward')),
  '/operations/inventory': lazy(() => import('@/pages/operations/inventory')),
  '/sales/sales': lazy(() => import('@/pages/sales/sales')),
  '/sales/purchases': lazy(() => import('@/pages/sales/purchases')),
  '/finance/payments': lazy(() => import('@/pages/finance/payments')),
  '/finance/expenses': lazy(() => import('@/pages/finance/expenses')),
  '/finance/accounting': lazy(() => import('@/pages/finance/accounting')),
  '/finance/tally': lazy(() => import('@/pages/finance/tally')),
  '/masters/parties': lazy(() => import('@/pages/masters/parties')),
  '/masters/items': lazy(() => import('@/pages/masters/items')),
  '/masters/sites': lazy(() => import('@/pages/masters/sites')),
  '/masters/gst': lazy(() => import('@/pages/masters/gst')),
  '/workforce/attendance': lazy(() => import('@/pages/workforce/attendance')),
  '/workforce/employees': lazy(() => import('@/pages/workforce/employees')),
  '/workforce/leave': lazy(() => import('@/pages/workforce/leave')),
  '/administration/users': lazy(() => import('@/pages/administration/users')),
  '/administration/roles': lazy(() => import('@/pages/administration/roles')),
  '/administration/audit-logs': lazy(() => import('@/pages/administration/auditLogs')),
  '/administration/settings': lazy(() => import('@/pages/administration/settings')),
}
