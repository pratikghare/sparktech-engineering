import { useState, useMemo } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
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
  Settings2Icon,
  FileSpreadsheetIcon,
  FileTextIcon,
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
import { DateRangePicker, type DateRange } from '@/components/dateRangePicker'
import { Spinner } from '@/components/spinner'
import {
  exportToExcel, exportToCsv,
  exportBilledToExcel, exportBilledToCsv,
  exportBilledByFyToExcel, exportBilledByFyToCsv,
  type BilledExportRecord,
} from '@/lib/exportData'

interface DataTableProps<TData extends object> {
  data: TData[]
  columns: ColumnDef<TData, unknown>[]
  rowActions?: RowAction<TData>[]
  bulkActions?: BulkAction<TData>[]
  searchable?: boolean
  defaultPageSize?: number
  toolbar?: React.ReactNode
  /** Key in each row that holds a DD.MM.YYYY date string — enables the date range picker */
  dateKey?: keyof TData
  isLoading?: boolean
  /** Base file name (no extension) used when exporting via the Actions menu */
  exportFileName?: string
  /** Use the GST-rate-bucketed export layout (Sales/Purchases bill registers) instead of a flat column dump */
  billedExport?: boolean
  /** Label for the grand-total row in the by-FY export, e.g. "Sales" / "Purchases" */
  billedEntityLabel?: string
}

export function DataTable<TData extends object>({
  data,
  columns,
  rowActions,
  bulkActions,
  searchable = true,
  defaultPageSize = 20,
  toolbar,
  dateKey,
  isLoading = false,
  exportFileName = 'export',
  billedExport = false,
  billedEntityLabel = 'Records',
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [dateRange, setDateRange] = useState<DateRange>({ from: undefined, to: undefined })
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const [pageSize, setPageSize] = useState(defaultPageSize)
  const [pageIndex, setPageIndex] = useState(0)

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
              {rowActions!.flatMap((action, i) => [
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

  // Client-side search + date range — filter before handing data to TanStack
  const filteredData = useMemo(() => {
    let rows = data

    const q = globalFilter.trim().toLowerCase()
    if (q) {
      rows = rows.filter((row) =>
        Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(q))
      )
    }

    if (dateKey && (dateRange.from || dateRange.to)) {
      const from = dateRange.from ? dateRange.from.getTime() : -Infinity
      const to   = dateRange.to   ? new Date(dateRange.to).setHours(23, 59, 59, 999) : Infinity
      rows = rows.filter((row) => {
        const parts = String(row[dateKey] ?? '').split('.')
        if (parts.length !== 3) return true
        const t = new Date(`${parts[2]}-${parts[1]}-${parts[0]}T00:00:00`).getTime()
        return !isNaN(t) && t >= from && t <= to
      })
    }

    return rows
  }, [data, globalFilter, dateKey, dateRange])

  const table = useReactTable({
    data: filteredData,
    columns: allColumns,
    state: {
      sorting,
      rowSelection,
      pagination: { pageIndex, pageSize },
    },
    enableRowSelection: true,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: (updater) => {
      const next =
        typeof updater === 'function' ? updater({ pageIndex, pageSize }) : updater
      setPageIndex(next.pageIndex)
      setPageSize(next.pageSize)
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original)
  const totalRows = filteredData.length
  const firstRow = pageIndex * pageSize + 1
  const lastRow = Math.min((pageIndex + 1) * pageSize, totalRows)

  return (
    <div className="flex flex-col gap-3 flex-1 min-h-0">
      {/* Toolbar — always search + date picker + add button */}
      <div className="flex items-center gap-2 flex-wrap min-h-8 shrink-0">
        {searchable && (
          <div className="relative flex-1">
            <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search..."
              value={globalFilter}
              onChange={(e) => {
                setGlobalFilter(e.target.value)
                setPageIndex(0)
              }}
              disabled={isLoading}
              className="pl-8 w-full"
            />
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          {dateKey && (
            <DateRangePicker
              value={dateRange}
              onChange={(r) => {
                setDateRange(r ?? { from: undefined, to: undefined })
                setPageIndex(0)
              }}
            />
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(buttonVariants({ variant: 'outline', size: 'icon' }))}
              aria-label="Actions"
            >
              <Settings2Icon />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="bottom" align="end" className="w-auto min-w-52">
              <DropdownMenuItem
                onClick={() => billedExport
                  ? exportBilledToExcel(filteredData as unknown as BilledExportRecord[], exportFileName)
                  : exportToExcel(filteredData, columns, exportFileName)
                }
              >
                <FileSpreadsheetIcon />
                Export as Excel
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => billedExport
                  ? exportBilledToCsv(filteredData as unknown as BilledExportRecord[], exportFileName)
                  : exportToCsv(filteredData, columns, exportFileName)
                }
              >
                <FileTextIcon />
                Export as CSV
              </DropdownMenuItem>
              {billedExport && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => exportBilledByFyToExcel(
                      filteredData as unknown as BilledExportRecord[], `${exportFileName}-by-fy`, billedEntityLabel,
                    )}
                  >
                    <FileSpreadsheetIcon />
                    Export as Excel (by FY)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => exportBilledByFyToCsv(
                      filteredData as unknown as BilledExportRecord[], `${exportFileName}-by-fy`, billedEntityLabel,
                    )}
                  >
                    <FileTextIcon />
                    Export as CSV (by FY)
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          {toolbar}
        </div>
      </div>

      {/* Table — flex-1 so it fills all remaining height between toolbar and pagination */}
      <div className="rounded-lg border overflow-hidden flex-1 min-h-0 flex flex-col">
        <div className="flex-1 min-h-0 overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-muted border-b sticky top-0 z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort()
                    const sorted = header.column.getIsSorted()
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
                        onClick={
                          canSort
                            ? header.column.getToggleSortingHandler()
                            : undefined
                        }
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
                              {sorted === 'asc' ? (
                                <ChevronUpIcon className="size-3" />
                              ) : sorted === 'desc' ? (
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
                          'px-3 py-2.5',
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
                onClick={() => { action.onClick(selectedRows); table.resetRowSelection() }}
              >
                {action.icon}
                {action.label}
              </Button>
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => table.resetRowSelection()}
              className="text-muted-foreground"
            >
              Clear
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            {totalRows === 0 ? 'No results' : `Showing ${firstRow}–${lastRow} of ${totalRows}`}
          </span>
        )}

        {/* Right — rows per page + pagination, always visible */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Rows per page</span>
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPageIndex(0) }}
              className="h-7 rounded-md border border-input bg-background px-2 text-xs text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
            >
              {[10, 20, 50, 100].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
              <ChevronLeftIcon />
            </Button>
            <span className="text-xs text-muted-foreground px-1">
              {pageIndex + 1} / {table.getPageCount() || 1}
            </span>
            <Button variant="outline" size="icon-sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
              <ChevronRightIcon />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
