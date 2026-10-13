import { Loader2Icon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SpinnerProps {
  className?: string
  size?: number
}

/** A centered spinner that fills its parent. Use inside a container with a defined height. */
export function Spinner({ className, size = 20 }: SpinnerProps) {
  return (
    <div className={cn('flex flex-1 items-center justify-center', className)}>
      <Loader2Icon className="animate-spin text-muted-foreground" style={{ width: size, height: size }} />
    </div>
  )
}
