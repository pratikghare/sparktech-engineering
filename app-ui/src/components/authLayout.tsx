import { BarChart3, PackageCheck, ShieldCheck, Users } from 'lucide-react'
import { COMPANY_NAME } from '@/config/app'

const features = [
  { icon: PackageCheck, title: 'Operations', description: 'Manage inward, outward and inventory seamlessly' },
  { icon: BarChart3, title: 'Finance', description: 'Track payments, expenses and accounting in one place' },
  { icon: Users, title: 'Workforce', description: 'Attendance, leave and employee management simplified' },
  { icon: ShieldCheck, title: 'Secure & Reliable', description: 'Role-based access with full audit trail' },
]

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-[480px] xl:w-[560px] shrink-0 flex-col bg-zinc-950 text-white p-10 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(99,102,241,0.15),_transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_rgba(99,102,241,0.1),_transparent_60%)]" />
        <div className="absolute top-0 right-0 w-px h-full bg-gradient-to-b from-transparent via-white/10 to-transparent" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-500/30">
            <span className="text-base font-bold text-white">S</span>
          </div>
          <span className="text-lg font-semibold tracking-tight">{COMPANY_NAME}</span>
        </div>

        <div className="relative z-10 mt-auto mb-10">
          <h1 className="text-3xl font-semibold leading-snug tracking-tight">
            Everything your business<br />needs, in one place.
          </h1>
          <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
            Streamline operations, track finances, and manage your workforce — built for growing businesses.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-3">
          {features.map(f => (
            <div key={f.title} className="rounded-xl bg-white/5 border border-white/8 p-3.5 backdrop-blur-sm">
              <f.icon className="size-4 text-indigo-400 mb-2" />
              <p className="text-sm font-medium">{f.title}</p>
              <p className="mt-0.5 text-xs text-zinc-500 leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>

        <p className="relative z-10 mt-6 text-xs text-zinc-600">
          © {new Date().getFullYear()} {COMPANY_NAME}. All rights reserved.
        </p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-12">
        <div className="lg:hidden flex items-center gap-2.5 mb-8">
          <div className="flex size-8 items-center justify-center rounded-lg bg-indigo-500">
            <span className="text-sm font-bold text-white">S</span>
          </div>
          <span className="text-base font-semibold">{COMPANY_NAME}</span>
        </div>

        <div className="w-full max-w-[400px]">
          {children}
        </div>
      </div>
    </div>
  )
}
