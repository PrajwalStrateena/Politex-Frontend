import { useCallback, useState } from 'react'
import { downloadCsv, toCsv } from '@/lib/csv'
import { columnHeader, columnValue, maskValue } from './column-utils'
import type { GridColumn, GridQuery, GridResult, GridRow } from './types'

const EXPORT_CHUNK = 500

interface ExportOptions<T extends GridRow> {
  fetcher: (query: GridQuery) => Promise<GridResult<T>>
  /** Columns to include, in order (the visible ones) */
  columns: GridColumn<T>[]
  query: GridQuery
  fileName: string
  canReveal: boolean
}

/** Fetch every page matching `query` (ignores the current page) and build CSV text. */
export async function buildExportCsv<T extends GridRow>({
  fetcher,
  columns,
  query,
  canReveal,
}: Omit<ExportOptions<T>, 'fileName'>) {
  const rows: T[] = []
  for (let page = 0; ; page++) {
    const result = await fetcher({ ...query, page, pageSize: EXPORT_CHUNK })
    rows.push(...result.rows)
    if (result.rows.length === 0 || rows.length >= result.total) break
  }

  const header = columns.map(columnHeader)
  const body = rows.map((row) =>
    columns.map((column) => {
      const value = column.exportValue ? column.exportValue(row) : columnValue(column, row)
      return column.sensitive && !canReveal && value ? maskValue(String(value)) : value
    }),
  )
  return { csv: toCsv([header, ...body]), count: rows.length }
}

export function useGridExport<T extends GridRow>() {
  const [exporting, setExporting] = useState(false)

  const exportCsv = useCallback(async ({ fileName, ...options }: ExportOptions<T>) => {
    setExporting(true)
    try {
      const { csv, count } = await buildExportCsv(options)
      const stamp = new Date().toISOString().slice(0, 10)
      downloadCsv(`${fileName}-${stamp}.csv`, csv)
      return count
    } finally {
      setExporting(false)
    }
  }, [])

  return { exporting, exportCsv }
}
