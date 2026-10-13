export default function WorkInProgress() {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-6 text-center">
      <svg
        width="120"
        height="120"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-muted-foreground/30"
      >
        <circle cx="60" cy="60" r="56" stroke="currentColor" strokeWidth="3" strokeDasharray="8 5" />
        <path
          d="M44 76 L38 82 M76 44 L82 38"
          stroke="currentColor" strokeWidth="3" strokeLinecap="round"
        />
        <rect x="34" y="50" width="52" height="32" rx="4" stroke="currentColor" strokeWidth="3" />
        <path
          d="M34 58 H86"
          stroke="currentColor" strokeWidth="3"
        />
        <circle cx="42" cy="54" r="2.5" fill="currentColor" />
        <circle cx="50" cy="54" r="2.5" fill="currentColor" />
        <path
          d="M60 38 L64 30 L60 34 L56 26"
          stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        />
        <path
          d="M46 68 H74"
          stroke="currentColor" strokeWidth="3" strokeLinecap="round"
        />
        <path
          d="M46 74 H64"
          stroke="currentColor" strokeWidth="3" strokeLinecap="round"
        />
      </svg>

      <div className="space-y-2">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          We're working on it
        </h2>
        <p className="text-sm text-muted-foreground max-w-xs">
          This page is under construction. Check back soon — great things are coming.
        </p>
      </div>
    </div>
  )
}
