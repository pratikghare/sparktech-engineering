import { useMemo } from 'react'
import { Sunrise, Sun, Sunset, Moon } from 'lucide-react'
import { useAuth } from '@/context/authContext'

function greetingFor(hour: number) {
  if (hour < 5) return { text: 'Working late', Icon: Moon }
  if (hour < 12) return { text: 'Good morning', Icon: Sunrise }
  if (hour < 17) return { text: 'Good afternoon', Icon: Sun }
  if (hour < 21) return { text: 'Good evening', Icon: Sunset }
  return { text: 'Good evening', Icon: Moon }
}

/** Simple flat-geometric skyline + crane, kept to basic shapes so it renders
 * crisply at any size without depending on external art assets. */
function SkylineIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 160" fill="none" className={className} aria-hidden="true">
      <circle cx="150" cy="40" r="34" fill="white" fillOpacity="0.08" />
      <rect x="18" y="88" width="26" height="56" rx="2" fill="white" fillOpacity="0.14" />
      <rect x="50" y="66" width="30" height="78" rx="2" fill="white" fillOpacity="0.2" />
      <rect x="86" y="102" width="24" height="42" rx="2" fill="white" fillOpacity="0.14" />
      <rect x="56" y="78" width="6" height="6" fill="white" fillOpacity="0.35" />
      <rect x="66" y="78" width="6" height="6" fill="white" fillOpacity="0.35" />
      <rect x="56" y="90" width="6" height="6" fill="white" fillOpacity="0.35" />
      <rect x="66" y="90" width="6" height="6" fill="white" fillOpacity="0.35" />
      <line x1="130" y1="144" x2="130" y2="34" stroke="white" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
      <line x1="130" y1="34" x2="176" y2="34" stroke="white" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
      <line x1="130" y1="34" x2="110" y2="46" stroke="white" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
      <line x1="152" y1="34" x2="152" y2="56" stroke="white" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="146" y="54" width="12" height="10" rx="1.5" fill="white" fillOpacity="0.5" />
      <line x1="118" y1="144" x2="182" y2="144" stroke="white" strokeOpacity="0.25" strokeWidth="3" strokeLinecap="round" />
      <circle cx="34" cy="60" r="3" fill="white" fillOpacity="0.5" />
      <circle cx="176" cy="76" r="2.5" fill="white" fillOpacity="0.4" />
      <circle cx="98" cy="30" r="2" fill="white" fillOpacity="0.35" />
    </svg>
  )
}

export function WelcomeBanner() {
  const { user } = useAuth()

  const { greetText, GreetIcon, dateStr } = useMemo(() => {
    const now = new Date()
    const { text, Icon } = greetingFor(now.getHours())
    return {
      greetText: text,
      GreetIcon: Icon,
      dateStr: now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }),
    }
  }, [])

  const firstName = user?.name?.split(' ')[0]

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-800 dark:from-indigo-950 dark:via-indigo-900 dark:to-zinc-950 text-white shadow-sm">
      <div className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-10 size-48 rounded-full bg-white/10 blur-3xl" />

      <div className="relative flex items-center justify-between gap-6 px-5 py-6 sm:px-8 sm:py-7">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-medium text-indigo-100/90 sm:text-sm">
            <GreetIcon className="size-3.5 sm:size-4" />
            {greetText}
          </p>
          <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
            {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
          </h1>
          <p className="mt-1.5 text-xs text-indigo-100/80 sm:text-sm">
            {dateStr} · Here's what's happening at Sparktech Engineering today.
          </p>
        </div>

        <SkylineIllustration className="hidden shrink-0 sm:block sm:size-28 lg:size-36" />
      </div>
    </div>
  )
}
