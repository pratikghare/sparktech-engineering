import type { LucideIcon } from 'lucide-react'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Banknote,
  BookOpen,
  Box,
  Building2,
  CalendarCheck,
  CalendarX,
  Calculator,
  CreditCard,
  Database,
  FileSearch,
  FileText,
  LayoutDashboard,
  Package,
  Percent,
  Receipt,
  Settings,
  Shield,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  UserCog,
  UserCheck,
  Users,
  Warehouse,
} from 'lucide-react'

export type NavSubItem = {
  title: string
  path: string
  icon: LucideIcon
}

export type NavSection = {
  key: string
  title: string
  icon: LucideIcon
  items: NavSubItem[]
}

export type NavConfig = {
  dashboard: {
    title: string
    path: string
    icon: LucideIcon
  }
  sections: NavSection[]
}

export const navigation: NavConfig = {
  dashboard: {
    title: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
  },
  sections: [
    {
      key: 'operations',
      title: 'Operations',
      icon: Package,
      items: [
        { title: 'Inward', path: '/operations/inward', icon: ArrowDownToLine },
        { title: 'Outward', path: '/operations/outward', icon: ArrowUpFromLine },
        { title: 'Inventory', path: '/operations/inventory', icon: Warehouse },
      ],
    },
    {
      key: 'sales-purchase',
      title: 'Sales & Purchase',
      icon: ShoppingCart,
      items: [
        { title: 'Sales', path: '/sales/sales', icon: TrendingUp },
        { title: 'Purchases', path: '/sales/purchases', icon: ShoppingBag },
      ],
    },
    {
      key: 'finance',
      title: 'Finance',
      icon: Banknote,
      items: [
        { title: 'Payments', path: '/finance/payments', icon: CreditCard },
        { title: 'Expenses', path: '/finance/expenses', icon: Receipt },
        { title: 'Accounting', path: '/finance/accounting', icon: BookOpen },
        { title: 'Tally', path: '/finance/tally', icon: Calculator },
      ],
    },
    {
      key: 'masters',
      title: 'Masters',
      icon: Database,
      items: [
        { title: 'Parties', path: '/masters/parties', icon: Building2 },
        { title: 'Items', path: '/masters/items', icon: Box },
        { title: 'Sites', path: '/masters/sites', icon: FileText },
        { title: 'GST', path: '/masters/gst', icon: Percent },
      ],
    },
    {
      key: 'workforce',
      title: 'Workforce',
      icon: Users,
      items: [
        { title: 'Attendance', path: '/workforce/attendance', icon: CalendarCheck },
        { title: 'Employees', path: '/workforce/employees', icon: UserCheck },
        { title: 'Leave', path: '/workforce/leave', icon: CalendarX },
      ],
    },
    {
      key: 'administration',
      title: 'Administration',
      icon: Settings,
      items: [
        { title: 'Users', path: '/administration/users', icon: UserCog },
        { title: 'Roles', path: '/administration/roles', icon: Shield },
        { title: 'Audit Logs', path: '/administration/audit-logs', icon: FileSearch },
        { title: 'Settings', path: '/administration/settings', icon: Settings },
      ],
    },
  ],
}
