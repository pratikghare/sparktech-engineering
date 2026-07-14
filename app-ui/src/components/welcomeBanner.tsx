import { useMemo } from 'react'
import { Sunrise, Sun, Sunset, Moon } from 'lucide-react'
import { useAuth } from '@/context/authContext'

type Period = 'night' | 'morning' | 'afternoon' | 'evening'

function greetingFor(hour: number) {
  if (hour < 5) {
    return {
      text: 'Working late',
      Icon: Moon,
      gradient: 'from-slate-700 via-indigo-900 to-slate-950 dark:from-slate-900 dark:via-indigo-950 dark:to-black',
      period: 'night' as Period,
    }
  }
  if (hour < 12) {
    return {
      text: 'Good morning',
      Icon: Sunrise,
      gradient: 'from-amber-400 via-orange-500 to-rose-500 dark:from-amber-900 dark:via-orange-900 dark:to-rose-950',
      period: 'morning' as Period,
    }
  }
  if (hour < 17) {
    return {
      text: 'Good afternoon',
      Icon: Sun,
      gradient: 'from-sky-400 via-blue-500 to-indigo-600 dark:from-sky-950 dark:via-blue-900 dark:to-indigo-950',
      period: 'afternoon' as Period,
    }
  }
  if (hour < 21) {
    return {
      text: 'Good evening',
      Icon: Sunset,
      gradient: 'from-orange-500 via-pink-600 to-purple-700 dark:from-orange-950 dark:via-pink-950 dark:to-purple-950',
      period: 'evening' as Period,
    }
  }
  return {
    text: 'Good evening',
    Icon: Moon,
    gradient: 'from-indigo-600 via-indigo-800 to-slate-950 dark:from-indigo-950 dark:via-indigo-900 dark:to-zinc-950',
    period: 'night' as Period,
  }
}

/** Sun/moon + stars in the sky, tuned per time-of-day period so the scene matches the gradient. */
function CelestialBody({ period }: { period: Period }) {
  if (period === 'night') {
    return (
      <>
        <path
          d="M158 22a20 20 0 1 0 8 32 26 26 0 0 1-8-32Z"
          fill="#f1f5f9"
          fillOpacity="0.85"
        />
        <circle cx="40" cy="24" r="1.6" fill="white" fillOpacity="0.7" />
        <circle cx="34" cy="60" r="2.6" fill="white" fillOpacity="0.65" />
        <circle cx="176" cy="76" r="2.2" fill="white" fillOpacity="0.55" />
        <circle cx="98" cy="30" r="1.8" fill="white" fillOpacity="0.5" />
        <circle cx="118" cy="18" r="1.4" fill="white" fillOpacity="0.55" />
        <circle cx="60" cy="20" r="1.2" fill="white" fillOpacity="0.45" />
      </>
    )
  }
  if (period === 'evening') {
    return (
      <>
        <circle cx="150" cy="40" r="30" fill="#fed7aa" fillOpacity="0.8" />
        <circle cx="34" cy="60" r="2" fill="white" fillOpacity="0.4" />
        <circle cx="176" cy="76" r="1.6" fill="white" fillOpacity="0.35" />
      </>
    )
  }
  // morning + afternoon: bright sun with rays, no stars
  return (
    <>
      <circle cx="150" cy="40" r="26" fill="#fef9c3" fillOpacity="0.9" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
        <line
          key={deg}
          x1={150 + Math.cos((deg * Math.PI) / 180) * 34}
          y1={40 + Math.sin((deg * Math.PI) / 180) * 34}
          x2={150 + Math.cos((deg * Math.PI) / 180) * 42}
          y2={40 + Math.sin((deg * Math.PI) / 180) * 42}
          stroke="white"
          strokeOpacity="0.55"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      ))}
    </>
  )
}

/** Simple flat-geometric skyline + crane, kept to basic shapes so it renders
 * crisply at any size without depending on external art assets. */
function SkylineIllustration({ className, period }: { className?: string; period: Period }) {
  return (
    <svg viewBox="0 0 200 160" fill="none" className={className} aria-hidden="true">
      <CelestialBody period={period} />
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
    </svg>
  )
}

export function WelcomeBanner() {
  const { user } = useAuth()

  const { greetText, GreetIcon, gradient, period, dateStr } = useMemo(() => {
    const now = new Date()
    const { text, Icon, gradient, period } = greetingFor(now.getHours())
    return {
      greetText: text,
      GreetIcon: Icon,
      gradient,
      period,
      dateStr: now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }),
    }
  }, [])

  const firstName = user?.name?.split(' ')[0]

  return (
    <div className={`relative overflow-hidden rounded-xl bg-gradient-to-br ${gradient} text-white shadow-sm`}>
      <div className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-10 size-48 rounded-full bg-white/10 blur-3xl" />

      <div className="relative flex items-center justify-between gap-6 px-5 py-6 sm:px-8 sm:py-7">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-medium text-indigo-100/90 sm:text-sm">
            <GreetIcon className="size-3.5 sm:size-4" />
            {dateStr}
          </p>
          <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl lg:text-3xl">
            {firstName ? `${greetText}, ${firstName}` : greetText}
          </h1>
          <p className="mt-1.5 text-xs text-indigo-100/80 sm:text-sm">
            Here's what's happening at Sparktech Engineering today.
          </p>
        </div>

        <SkylineIllustration className="hidden shrink-0 sm:block sm:size-28 lg:size-36" period={period} />
      </div>
    </div>
  )
}
