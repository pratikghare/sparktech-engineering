import { useNavigate } from 'react-router'
import { CompassIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  const navigate = useNavigate()

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-6 text-center">
      <div className="relative flex items-center justify-center">
        <span className="text-8xl font-bold tracking-tight text-muted-foreground/15 select-none">
          404
        </span>
        <CompassIcon className="absolute size-10 text-muted-foreground/40" strokeWidth={1.5} />
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          Page not found
        </h2>
        <p className="text-sm text-muted-foreground max-w-xs">
          The page you're looking for doesn't exist or may have been moved.
        </p>
      </div>

      <Button onClick={() => navigate('/')}>Back to Dashboard</Button>
    </div>
  )
}
