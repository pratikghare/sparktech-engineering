import { Popover } from '@base-ui/react/popover'
import { format } from 'date-fns'
import { CalendarIcon } from 'lucide-react'
import { type DateRange } from 'react-day-picker'
import { Calendar } from '@/components/ui/calendar'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export type { DateRange }

interface DateRangePickerProps {
  value: DateRange
  onChange: (range: DateRange | undefined) => void
}

function label(value: DateRange) {
  if (!value.from && !value.to) return 'Date range'
  const from = value.from ? format(value.from, 'dd MMM yy') : '?'
  const to   = value.to   ? format(value.to,   'dd MMM yy') : '?'
  return `${from} – ${to}`
}

export function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const hasRange = value.from || value.to

  return (
    <Popover.Root>
      <Popover.Trigger
        className={cn(
          buttonVariants({ variant: hasRange ? 'default' : 'outline' }),
          'gap-1.5'
        )}
      >
        <CalendarIcon />
        <span>{label(value)}</span>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={4} className="z-50">
          <Popover.Popup
            className={cn(
              'rounded-lg border bg-popover shadow-md ring-1 ring-foreground/10',
              'origin-(--transform-origin)',
              'data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95',
              'data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
              'duration-100 outline-none overflow-hidden'
            )}
          >
            <Calendar
              mode="range"
              selected={value}
              onSelect={onChange}
              numberOfMonths={2}
              autoFocus
            />
            {hasRange && (
              <div className="border-t px-3 pb-3 pt-2">
                <button
                  onClick={() => onChange({ from: undefined, to: undefined })}
                  className="w-full rounded-md py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                >
                  Clear selection
                </button>
              </div>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
