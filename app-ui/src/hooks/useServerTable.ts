import { useEffect, useState } from 'react'
import type { DateRange } from 'react-day-picker'

export type SortDir = 'ASC' | 'DESC'

interface UseServerTableOptions {
  defaultPageSize?: number
}

export interface ServerTableVariables {
  page: number
  pageSize: number
  search?: string
  sortBy?: string
  sortDir?: SortDir
  fyYear?: string
  dateFrom?: string
  dateTo?: string
}

export interface ServerTableProps {
  searchValue: string
  onSearchChange: (value: string) => void
  sortBy?: string
  sortDir: SortDir
  onSortChange: (columnId: string) => void
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  fyYear?: string
  onFyYearChange: (fyYear: string | undefined) => void
  dateRange: DateRange
  onDateRangeChange: (range: DateRange) => void
  onClearFilters: () => void
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Owns all list-page query state (search debounce, sort, page, FY/date filters) and
 * returns both the GraphQL variables and the controlled props DataTable needs to
 * visually reflect that same state. */
export function useServerTable(options: UseServerTableOptions = {}) {
  const { defaultPageSize = 20 } = options

  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [sortBy, setSortBy] = useState<string | undefined>(undefined)
  const [sortDir, setSortDir] = useState<SortDir>('DESC')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(defaultPageSize)
  const [fyYear, setFyYear] = useState<string | undefined>(undefined)
  const [dateRange, setDateRange] = useState<DateRange>({ from: undefined, to: undefined })

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [searchInput])

  function onSortChange(columnId: string) {
    if (sortBy !== columnId) {
      setSortBy(columnId)
      setSortDir('ASC')
    } else if (sortDir === 'ASC') {
      setSortDir('DESC')
    } else {
      setSortBy(undefined)
      setSortDir('DESC')
    }
    setPage(1)
  }

  function onPageSizeChange(size: number) {
    setPageSize(size)
    setPage(1)
  }

  function onFyYearChange(fy: string | undefined) {
    setFyYear(fy)
    setPage(1)
  }

  function onDateRangeChange(range: DateRange) {
    setDateRange(range)
    setPage(1)
  }

  function onClearFilters() {
    setFyYear(undefined)
    setDateRange({ from: undefined, to: undefined })
    setPage(1)
  }

  const variables: ServerTableVariables = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    sortBy,
    sortDir,
    fyYear,
    dateFrom: dateRange.from ? toIsoDate(dateRange.from) : undefined,
    dateTo: dateRange.to ? toIsoDate(dateRange.to) : undefined,
  }

  const tableProps: ServerTableProps = {
    searchValue: searchInput,
    onSearchChange: setSearchInput,
    sortBy,
    sortDir,
    onSortChange,
    page,
    pageSize,
    onPageChange: setPage,
    onPageSizeChange,
    fyYear,
    onFyYearChange,
    dateRange,
    onDateRangeChange,
    onClearFilters,
  }

  return { variables, tableProps }
}
