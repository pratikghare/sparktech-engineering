import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@apollo/client/react'
import { SITES } from '@/graphql/documents'
import { FormInput } from '@/components/formSheet'
import { cn } from '@/lib/utils'

export interface SiteOption {
  id: number
  name: string
}

interface SiteAutocompleteProps {
  value: string
  onChange: (value: string) => void
  /** Called when the user picks an existing site from the dropdown (not on free-typed text). */
  onSelectSite: (site: SiteOption) => void
  placeholder?: string
  disabled?: boolean
}

/** Type-ahead search against the Sites master list. Site is stored as free text in every
 * transactional table (no site_id FK exists), so this only ever fills in the name. */
export function SiteAutocomplete({ value, onChange, onSelectSite, placeholder, disabled }: SiteAutocompleteProps) {
  const [open, setOpen] = useState(false)
  const [debounced, setDebounced] = useState(value)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), 250)
    return () => clearTimeout(t)
  }, [value])

  const { data } = useQuery<{ sites: { items: SiteOption[] } }>(SITES, {
    variables: { search: debounced || undefined, page: 1, pageSize: 8 },
    skip: disabled,
  })
  const options = data?.sites.items ?? []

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
              onClick={() => { onSelectSite(opt); setOpen(false) }}
              className="w-full rounded-md px-2 py-1.5 text-left text-sm font-medium hover:bg-accent hover:text-accent-foreground"
            >
              {opt.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
