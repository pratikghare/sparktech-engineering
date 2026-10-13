import { useState } from 'react'
import { Popover } from '@base-ui/react/popover'
import { FilterIcon } from 'lucide-react'
import { Calendar } from '@/components/ui/calendar'
import { buttonVariants } from '@/components/ui/button'
import { FormSelect } from '@/components/formSheet'
import { cn } from '@/lib/utils'
import type { DateRange } from 'react-day-picker'

interface TableFiltersProps {
  fyFilter?: boolean
  fyOptions?: string[]
  fyYear?: string
  onFyYearChange: (fyYear: string | undefined) => void
  dateKey?: boolean
  dateRange: DateRange
  onDateRangeChange: (range: DateRange) => void
  onClearFilters: () => void
}

export function TableFilters({
  fyFilter = false,
  fyOptions = [],
  fyYear,
  onFyYearChange,
  dateKey = false,
  dateRange,
  onDateRangeChange,
  onClearFilters,
}: TableFiltersProps) {
  const [draftFy, setDraftFy] = useState(fyYear)
  const [draftRange, setDraftRange] = useState<DateRange>(dateRange)

  if (!fyFilter && !dateKey) return null

  const activeCount = (fyYear ? 1 : 0) + (dateRange.from || dateRange.to ? 1 : 0)

  function handleOpenChange(open: boolean) {
    if (open) {
      setDraftFy(fyYear)
      setDraftRange(dateRange)
    }
  }

  function apply() {
    onFyYearChange(draftFy)
    onDateRangeChange(draftRange)
  }

  function clearAll() {
    setDraftFy(undefined)
    setDraftRange({ from: undefined, to: undefined })
    onClearFilters()
  }

  return (
    <Popover.Root onOpenChange={handleOpenChange}>
      <Popover.Trigger
        className={cn(
          buttonVariants({ variant: activeCount > 0 ? 'default' : 'outline' }),
          'gap-1.5'
        )}
      >
        <FilterIcon />
        <span>{activeCount > 0 ? `Filters (${activeCount})` : 'Filters'}</span>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={4} className="z-50">
          <Popover.Popup
            className={cn(
              'rounded-lg border bg-popover shadow-md shadow-black/10 dark:shadow-black/40 ring-1 ring-foreground/10 w-fit min-w-52',
              'origin-(--transform-origin)',
              'data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95',
              'data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95',
              'duration-100 outline-none overflow-hidden'
            )}
          >
            <div className="flex flex-col gap-3 p-3">
              {fyFilter && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">Financial Year</span>
                  <FormSelect
                    value={draftFy ?? ''}
                    onChange={(e) => setDraftFy(e.target.value || undefined)}
                  >
                    <option value="">All years</option>
                    {fyOptions.map((fy) => (
                      <option key={fy} value={fy}>{fy}</option>
                    ))}
                  </FormSelect>
                </div>
              )}

              {dateKey && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">Date range</span>
                  <Calendar
                    mode="range"
                    selected={draftRange}
                    onSelect={(r) => setDraftRange(r ?? { from: undefined, to: undefined })}
                    numberOfMonths={1}
                    className="p-0"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 border-t p-3">
              <button
                onClick={clearAll}
                className="flex-1 rounded-md py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                Clear all
              </button>
              <Popover.Close
                onClick={apply}
                className={cn(buttonVariants({ size: 'sm' }), 'flex-1')}
              >
                Apply
              </Popover.Close>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
