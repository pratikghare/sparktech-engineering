import type { ReactNode } from 'react'
import type { RowData } from '@tanstack/react-table'

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: 'left' | 'right' | 'center'
  }
}

export interface RowAction<TData> {
  label: string
  icon?: ReactNode
  onClick: (row: TData) => void
  variant?: 'default' | 'destructive'
  separator?: boolean
  /** Hide this action for a given row, e.g. only allow Approve on PENDING requests. */
  hidden?: (row: TData) => boolean
}

export interface BulkAction<TData> {
  label: string
  icon?: ReactNode
  onClick: (rows: TData[]) => void
  variant?: 'default' | 'destructive'
}
