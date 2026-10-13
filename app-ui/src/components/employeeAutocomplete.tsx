import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@apollo/client/react'
import { EMPLOYEES } from '@/graphql/documents'
import { FormInput } from '@/components/formSheet'
import { cn } from '@/lib/utils'

export interface EmployeeOption {
  id: string
  firstName: string
  lastName: string
}

interface EmployeeAutocompleteProps {
  value: string
  onChange: (value: string) => void
  /** Called when the user picks an existing employee from the dropdown (not on free-typed text).
   * employeeId is a required FK here, so callers must track the selected id separately and only
   * allow Save once a real selection has been made (free text never carries a valid id). */
  onSelectEmployee: (employee: EmployeeOption) => void
  placeholder?: string
  disabled?: boolean
}

export function EmployeeAutocomplete({ value, onChange, onSelectEmployee, placeholder, disabled }: EmployeeAutocompleteProps) {
  const [open, setOpen] = useState(false)
  const [debounced, setDebounced] = useState(value)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), 250)
    return () => clearTimeout(t)
  }, [value])

  const { data } = useQuery<{ employees: { items: EmployeeOption[] } }>(EMPLOYEES, {
    variables: { search: debounced || undefined, page: 1, pageSize: 8 },
    skip: disabled,
  })
  const options = data?.employees.items ?? []

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div ref={containerRef} className="relative">
      <FormInput
        value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
      />
      {open && !disabled && options.length > 0 && (
        <div
          className={cn(
            'absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border bg-popover p-1',
            'shadow-md shadow-black/10 dark:shadow-black/40 ring-1 ring-foreground/10',
          )}
        >
          {options.map(opt => (
            <button
              key={opt.id}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { onSelectEmployee(opt); setOpen(false) }}
              className="flex w-full flex-col items-start gap-0.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent hover:text-accent-foreground"
            >
              <span className="font-medium">{opt.firstName} {opt.lastName}</span>
              <span className="font-mono text-xs text-muted-foreground">{opt.id}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
