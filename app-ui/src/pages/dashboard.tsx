import { useMemo } from 'react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useQuery } from '@apollo/client/react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { TrendingUp, TrendingDown, IndianRupee, ShoppingBag, Wrench, Package, Truck, HardHat } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Spinner } from '@/components/spinner'
import { WelcomeBanner } from '@/components/welcomeBanner'
import { DASHBOARD_STATS } from '@/graphql/documents'

// ── Types ─────────────────────────────────────────────────────────────
interface DashboardStats {
  totalSales: number
  totalPurchases: number
  totalLabour: number
  totalMaterial: number
  totalSiteExpenses: number
  totalExpenses: number
  netPL: number
  salesCount: number
  purchasesCount: number
  totalChallans: number
}

interface MonthlyFigure { month: string; sales: number; purchases: number }
interface FYFigure { fy: string; sales: number; purchases: number }
interface TopCustomer { partyName: string; total: number; count: number }

interface DashboardData {
  dashboardStats: DashboardStats
  monthlyFigures: MonthlyFigure[]
  fyFigures: FYFigure[]
  topCustomers: TopCustomer[]
}

// ── Formatters ────────────────────────────────────────────────────────
const inr = (v: number) =>
  v >= 1e7
    ? `₹${(v / 1e7).toFixed(2)} Cr`
    : v >= 1e5
    ? `₹${(v / 1e5).toFixed(2)} L`
    : `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`

const inrFull = (v: number) =>
  `₹${v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const C = {
  sales: '#3b82f6',
  purchases: '#f59e0b',
  labour: '#10b981',
  material: '#8b5cf6',
  site: '#f97316',
}

// ── Custom tooltip ────────────────────────────────────────────────────
interface TooltipPayloadItem {
  name?: string
  value: number
  color?: string
  fill?: string
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: TooltipPayloadItem[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 shadow-md text-xs min-w-[140px]">
      {label && <p className="font-medium text-foreground mb-1.5">{label}</p>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full shrink-0" style={{ background: p.color ?? p.fill }} />
            {p.name}
          </span>
          <span className="font-semibold text-foreground">{inrFull(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

// ── KPI card ──────────────────────────────────────────────────────────
function KpiCard({
  title, value, sub, icon: Icon, iconClass,
}: {
  title: string
  value: string
  sub: string
  icon: React.ElementType
  iconClass: string
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground">{title}</p>
            <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>
          </div>
          <div className={cn('shrink-0 rounded-lg p-2.5', iconClass)}>
            <Icon className="size-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Legend dot ────────────────────────────────────────────────────────
function Dot({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className="size-2 rounded-full shrink-0 inline-block" style={{ background: color }} />
      {label}
    </span>
  )
}

// ── Dashboard ─────────────────────────────────────────────────────────
export default function Dashboard() {
  const { data, loading } = useQuery<DashboardData>(DASHBOARD_STATS)

  const stats = data?.dashboardStats
  const monthlyChartData = data?.monthlyFigures ?? []
  const fyChartData = data?.fyFigures ?? []
  const topCustomersRaw = data?.topCustomers ?? []

  const topCustomers = useMemo(() =>
    topCustomersRaw.map(c => ({
      name: c.partyName.length > 24 ? c.partyName.slice(0, 22) + '…' : c.partyName,
      total: c.total,
    })),
  [topCustomersRaw])

  const costBreakdown = useMemo(() => stats ? [
    { name: 'Purchases', value: stats.totalPurchases, color: C.purchases },
    { name: 'Labour', value: stats.totalLabour, color: C.labour },
    { name: 'Material', value: stats.totalMaterial, color: C.material },
    { name: 'Site Expenses', value: stats.totalSiteExpenses, color: C.site },
  ] : [], [stats])

  const axisProps = {
    tick: { fontSize: 10, fill: 'var(--muted-foreground)' },
    axisLine: false as const,
    tickLine: false as const,
  }

  if (loading || !stats) {
    return (
      <div className="flex flex-col gap-4 pb-4 pt-2">
        <WelcomeBanner />
        <Spinner className="h-48" size={24} />
      </div>
    )
  }

  const netPL = stats.netPL

  return (
    <div className="flex flex-col gap-4 pb-4 pt-2">

      <WelcomeBanner />

      {/* ── KPI row ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          title="Total Revenue"
          value={inr(stats.totalSales)}
          sub={`${stats.salesCount} invoices`}
          icon={IndianRupee}
          iconClass="bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
        />
        <KpiCard
          title="Total Purchases"
          value={inr(stats.totalPurchases)}
          sub={`${stats.purchasesCount} bills`}
          icon={ShoppingBag}
          iconClass="bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400"
        />
        <KpiCard
          title="Operating Expenses"
          value={inr(stats.totalExpenses)}
          sub="Labour + Material + Site"
          icon={Wrench}
          iconClass="bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
        />
        <KpiCard
          title="Net P&L"
          value={`${netPL < 0 ? '−' : ''}${inr(Math.abs(netPL))}`}
          sub={netPL >= 0 ? 'Surplus' : 'Deficit'}
          icon={netPL >= 0 ? TrendingUp : TrendingDown}
          iconClass={netPL >= 0
            ? 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-400'
            : 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400'}
        />
      </div>

      {/* ── Monthly trend + Cost donut ────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-1 pt-4 px-5">
            <CardTitle className="text-sm font-semibold">Monthly Revenue vs Purchases</CardTitle>
            <CardDescription>Last 15 months with transaction activity</CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-4">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={monthlyChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.sales} stopOpacity={0.18} />
                    <stop offset="95%" stopColor={C.sales} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gPurchases" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.purchases} stopOpacity={0.18} />
                    <stop offset="95%" stopColor={C.purchases} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" {...axisProps} />
                <YAxis tickFormatter={inr} {...axisProps} width={58} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="sales" name="Revenue" stroke={C.sales} strokeWidth={2} fill="url(#gSales)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                <Area type="monotone" dataKey="purchases" name="Purchases" stroke={C.purchases} strokeWidth={2} fill="url(#gPurchases)" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
            <div className="flex items-center justify-center gap-5 mt-2">
              <Dot color={C.sales} label="Revenue" />
              <Dot color={C.purchases} label="Purchases" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1 pt-4 px-5">
            <CardTitle className="text-sm font-semibold">Cost Breakdown</CardTitle>
            <CardDescription>All expenses combined</CardDescription>
          </CardHeader>
          <CardContent className="px-5 pb-4">
            <ResponsiveContainer width="100%" height={150}>
              <PieChart>
                <Pie data={costBreakdown} cx="50%" cy="50%" innerRadius={42} outerRadius={68} dataKey="value" strokeWidth={0}>
                  {costBreakdown.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-3 flex flex-col gap-2">
              {costBreakdown.map(e => (
                <div key={e.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <span className="size-2 rounded-full shrink-0" style={{ background: e.color }} />
                    {e.name}
                  </span>
                  <span className="font-semibold">{inr(e.value)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── FY comparison + Top customers ─────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-1 pt-4 px-5">
            <CardTitle className="text-sm font-semibold">Revenue vs Purchases by FY</CardTitle>
            <CardDescription>Financial year wise comparison</CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-4">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={fyChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={3}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="fy" {...axisProps} />
                <YAxis tickFormatter={inr} {...axisProps} width={58} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="sales" name="Revenue" fill={C.sales} radius={[4, 4, 0, 0]} maxBarSize={26} />
                <Bar dataKey="purchases" name="Purchases" fill={C.purchases} radius={[4, 4, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
            <div className="flex items-center justify-center gap-5 mt-2">
              <Dot color={C.sales} label="Revenue" />
              <Dot color={C.purchases} label="Purchases" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1 pt-4 px-5">
            <CardTitle className="text-sm font-semibold">Top 5 Customers by Revenue</CardTitle>
            <CardDescription>Highest contributing parties</CardDescription>
          </CardHeader>
          <CardContent className="px-2 pb-4">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart layout="vertical" data={topCustomers} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" tickFormatter={inr} {...axisProps} />
                <YAxis type="category" dataKey="name" {...axisProps} width={130} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="total" name="Revenue" fill={C.sales} radius={[0, 4, 4, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* ── Ops stats ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: Truck, label: 'Outward Challans', value: stats.totalChallans.toLocaleString('en-IN'), sub: 'Total challans issued', cls: 'bg-sky-50 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400' },
          { icon: Package, label: 'Sales Invoices', value: stats.salesCount.toLocaleString('en-IN'), sub: 'Total invoices raised', cls: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' },
          { icon: HardHat, label: 'Labour Cost', value: inr(stats.totalLabour), sub: 'Total payments made', cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' },
          { icon: Wrench, label: 'Material Inward', value: inr(stats.totalMaterial), sub: 'Total material cost', cls: 'bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-400' },
        ].map(({ icon: Icon, label, value, sub, cls }) => (
          <Card key={label}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-muted-foreground">{label}</p>
                  <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>
                </div>
                <div className={cn('shrink-0 rounded-lg p-2.5', cls)}>
                  <Icon className="size-4" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

    </div>
  )
}
