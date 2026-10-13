import { useEffect, useMemo, useState } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
  type RowSelectionState,
} from '@tanstack/react-table'
import {
  MoreHorizontalIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  SearchIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  FileSpreadsheetIcon,
  Table2Icon,
  LoaderCircleIcon,
} from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import type { RowAction, BulkAction } from '@/types/dataTable'
import type { DateRange } from 'react-day-picker'
import { Spinner } from '@/components/spinner'
import { TableFilters } from '@/components/tableFilters'
import { downloadExport, type ExportParams } from '@/lib/exportDownload'
import type { SortDir } from '@/hooks/useServerTable'

export interface PageInfo {
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

interface DataTableProps<TData extends object> {
  /** Current page's rows only — pagination/search/sort/filters all happen server-side. */
  data: TData[]
  columns: ColumnDef<TData, unknown>[]
  rowActions?: RowAction<TData>[]
  bulkActions?: BulkAction<TData>[]
  searchable?: boolean
  toolbar?: React.ReactNode
  /** Key in each row that holds a DD.MM.YYYY date string — enables the date range filter */
  dateKey?: keyof TData
  isLoading?: boolean
  pageInfo?: PageInfo

  // Controlled state, normally spread in from useServerTable()'s tableProps.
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

  /** Enables the FY dropdown inside the Filters popover (Sales/Purchases only). */
  fyFilter?: boolean
  fyOptions?: string[]

  /** Server-side export — endpoint path under /export, e.g. "/sales". File name and
   * (for billed exports) the totals-row entity label are both owned by the server route. */
  exportEndpoint?: string
  exportParams?: ExportParams
  /** Use the GST-rate-bucketed export layout (Sales/Purchases bill registers) instead of a flat column dump */
  billedExport?: boolean
}

export function DataTable<TData extends object>({
  data,
  columns,
  rowActions,
  bulkActions,
  searchable = true,
  toolbar,
  dateKey,
  isLoading = false,
  pageInfo,
  searchValue,
  onSearchChange,
  sortBy,
  sortDir,
  onSortChange,
  page,
  onPageChange,
  pageSize,
  onPageSizeChange,
  fyYear,
  onFyYearChange,
  dateRange,
  onDateRangeChange,
  onClearFilters,
  fyFilter = false,
  fyOptions = [],
  exportEndpoint,
  exportParams = {},
  billedExport = false,
}: DataTableProps<TData>) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [exportingKey, setExportingKey] = useState<string | null>(null)

  // Row identity (and selection) is keyed by data.id — reset whenever a new page/sort/filter
  // fetch swaps out the underlying rows, so stale index-based selection can't leak across pages.
  useEffect(() => { setRowSelection({}) }, [data])

  const allColumns = useMemo<ColumnDef<TData, unknown>[]>(() => {
    const checkboxCol: ColumnDef<TData, unknown> = {
      id: '__select__',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(checked) => table.toggleAllPageRowsSelected(!!checked)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(checked) => row.toggleSelected(!!checked)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableGlobalFilter: false,
      size: 40,
    }

    const actionsCol: ColumnDef<TData, unknown> = {
      id: '__actions__',
      header: '',
      cell: ({ row }) => (
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
                'data-popup-open:bg-muted'
              )}
              aria-label="Row actions"
            >
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" align="end" className="w-auto min-w-40">
              {rowActions!
                .filter((action) => !action.hidden || !action.hidden(row.original))
                .flatMap((action, i) => [
                  ...(action.separator && i > 0
                    ? [<DropdownMenuSeparator key={`sep-${i}`} />]
                    : []),
                  <DropdownMenuItem
                    key={action.label}
                    variant={action.variant === 'destructive' ? 'destructive' : 'default'}
                    onClick={() => action.onClick(row.original)}
                  >
                    {action.icon}
                    {action.label}
                  </DropdownMenuItem>,
                ])}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
      enableSorting: false,
      enableGlobalFilter: false,
      size: 48,
    }

    return [
      checkboxCol,
      ...columns,
      ...(rowActions?.length ? [actionsCol] : []),
    ]
  }, [columns, rowActions])

  const table = useReactTable({
    data,
    columns: allColumns,
    state: { rowSelection },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
  })

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original)
  const totalCount = pageInfo?.totalCount ?? 0
  const firstRow = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const lastRow = Math.min(page * pageSize, totalCount)
  const totalPages = pageInfo?.totalPages ?? 1

  async function runExport(format: 'xlsx' | 'csv', layout: 'flat' | 'by-fy' = 'flat') {
    if (!exportEndpoint) return
    const key = `${format}-${layout}`
    setExportingKey(key)
    try {
      await downloadExport(exportEndpoint, exportParams, format, layout)
    } finally {
      setExportingKey(null)
    }
  }

  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0 min-w-0">
      {/* Toolbar — search + Filters popover + Actions menu, always visible */}
      <div className="flex items-center gap-2 flex-wrap min-h-8 shrink-0">
        {searchable && (
          <div className="relative flex-1 min-w-40">
            <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search..."
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              disabled={isLoading}
              className="pl-8 w-full"
            />
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          <TableFilters
            fyFilter={fyFilter}
            fyOptions={fyOptions}
            fyYear={fyYear}
            onFyYearChange={onFyYearChange}
            dateKey={!!dateKey}
            dateRange={dateRange}
            onDateRangeChange={onDateRangeChange}
            onClearFilters={onClearFilters}
          />
          {exportEndpoint && (
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(buttonVariants({ variant: 'outline', size: 'icon' }))}
                aria-label="Export"
              >
                <DownloadIcon />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="bottom" align="end" className="w-auto min-w-52">
                <DropdownMenuItem
                  onClick={() => runExport('xlsx')}
                  disabled={!!exportingKey}
                  className="focus:bg-emerald-50 dark:focus:bg-emerald-950/40"
                >
                  {exportingKey === 'xlsx-flat'
                    ? <LoaderCircleIcon className="animate-spin !text-emerald-600 dark:!text-emerald-400" />
                    : <FileSpreadsheetIcon className="!text-emerald-600 dark:!text-emerald-400" />}
                  Export as Excel
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => runExport('csv')}
                  disabled={!!exportingKey}
                  className="focus:bg-blue-50 dark:focus:bg-blue-950/40"
                >
                  {exportingKey === 'csv-flat'
                    ? <LoaderCircleIcon className="animate-spin !text-blue-600 dark:!text-blue-400" />
                    : <Table2Icon className="!text-blue-600 dark:!text-blue-400" />}
                  Export as CSV
                </DropdownMenuItem>
                {billedExport && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => runExport('xlsx', 'by-fy')}
                      disabled={!!exportingKey}
                      className="focus:bg-emerald-50 dark:focus:bg-emerald-950/40"
                    >
                      {exportingKey === 'xlsx-by-fy'
                        ? <LoaderCircleIcon className="animate-spin !text-emerald-600 dark:!text-emerald-400" />
                        : <FileSpreadsheetIcon className="!text-emerald-600 dark:!text-emerald-400" />}
                      Export as Excel (by FY)
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => runExport('csv', 'by-fy')}
                      disabled={!!exportingKey}
                      className="focus:bg-blue-50 dark:focus:bg-blue-950/40"
                    >
                      {exportingKey === 'csv-by-fy'
                        ? <LoaderCircleIcon className="animate-spin !text-blue-600 dark:!text-blue-400" />
                        : <Table2Icon className="!text-blue-600 dark:!text-blue-400" />}
                      Export as CSV (by FY)
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {toolbar}
        </div>
      </div>

      {/* Table — flex-1 so it fills all remaining height between toolbar and pagination */}
      <div className="rounded-lg border overflow-hidden flex-1 min-h-0 min-w-0 flex flex-col">
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-muted border-b sticky top-0 z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.columnDef.enableSorting !== false
                      && header.id !== '__select__' && header.id !== '__actions__'
                    const sorted = canSort && sortBy === header.column.id ? sortDir : null
                    return (
                      <th
                        key={header.id}
                        className={cn(
                          'h-10 px-3 text-xs font-medium text-muted-foreground whitespace-nowrap',
                          header.column.columnDef.meta?.align === 'right'
                            ? 'text-right'
                            : header.column.columnDef.meta?.align === 'center'
                            ? 'text-center'
                            : 'text-left',
                          canSort &&
                            'cursor-pointer select-none hover:text-foreground',
                          header.id === '__select__' && 'w-10',
                          header.id === '__actions__' && 'w-12',
                        )}
                        onClick={canSort ? () => onSortChange(header.column.id) : undefined}
                      >
                        <div className={cn(
                          'flex items-center gap-1',
                          header.column.columnDef.meta?.align === 'right' && 'justify-end',
                          header.column.columnDef.meta?.align === 'center' && 'justify-center',
                        )}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                          {canSort && (
                            <span className="text-muted-foreground/40">
                              {sorted === 'ASC' ? (
                                <ChevronUpIcon className="size-3" />
                              ) : sorted === 'DESC' ? (
                                <ChevronDownIcon className="size-3" />
                              ) : (
                                <ChevronsUpDownIcon className="size-3" />
                              )}
                            </span>
                          )}
                        </div>
                      </th>
                    )
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={allColumns.length} className="p-0">
                    <Spinner size={22} className="h-32" />
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={allColumns.length}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    No results found.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={cn(
                      'border-b last:border-0 transition-colors',
                      'hover:bg-muted/30',
                      row.getIsSelected() && 'bg-primary/5',
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={cn(
                          'px-3 py-2.5 whitespace-nowrap',
                          cell.column.columnDef.meta?.align === 'right' && 'text-right',
                          cell.column.columnDef.meta?.align === 'center' && 'text-center',
                          cell.column.id === '__select__' && 'w-10',
                          cell.column.id === '__actions__' && 'w-12',
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="flex items-center justify-between flex-wrap gap-2 shrink-0">
        {/* Left — selection state or row count */}
        {selectedRows.length > 0 ? (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 text-[0.8rem] font-semibold text-primary ring-1 ring-inset ring-primary/20 whitespace-nowrap">
              {selectedRows.length} selected
            </span>
            {bulkActions?.map((action) => (
              <Button
                key={action.label}
                size="sm"
                variant={action.variant === 'destructive' ? 'destructive' : 'outline'}
                onClick={() => { action.onClick(selectedRows); setRowSelection({}) }}
              >
                {action.icon}
                {action.label}
              </Button>
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRowSelection({})}
              className="text-muted-foreground"
            >
              Clear
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            {totalCount === 0 ? 'No results' : `Showing ${firstRow}–${lastRow} of ${totalCount}`}
          </span>
        )}

        {/* Right — rows per page + pagination, always visible */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Rows per page</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-7 rounded-md border border-input bg-background px-2 text-xs text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
            >
              {[10, 20, 50, 100].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
              <ChevronLeftIcon />
            </Button>
            <span className="text-xs text-muted-foreground px-1">
              {page} / {totalPages || 1}
            </span>
            <Button variant="outline" size="icon-sm" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}>
              <ChevronRightIcon />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
