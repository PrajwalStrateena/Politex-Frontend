import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/imports.py
// ---------------------------------------------------------------------------

/** Our fields a column of the file can fill */
export type ImportField =
  'description' | 'receivedAt' | 'citizenName' | 'citizenMobile' | 'place' | 'category'

export type ColumnMapping = Partial<Record<ImportField, string | null>>

export interface ImportDefaults {
  categoryId?: string | null
  geoId?: string | null
}

export interface RowFix {
  geoId?: string | null
  categoryId?: string | null
  skip?: boolean
}

export type BatchStatus = 'PENDING' | 'VALIDATED' | 'IMPORTED' | 'PARTIAL' | 'FAILED'
export type RowStatus = 'ready' | 'duplicate' | 'problem' | 'skipped' | 'imported'

export interface ImportSummary {
  id: number
  fileName: string
  status: BatchStatus
  totalRows: number
  importedRows: number
  duplicateRows: number
  failedRows: number
  startedAt: string
  finishedAt: string | null
  uploadedByName: string | null
}

export interface ImportBatch extends ImportSummary {
  fileType: string
  encoding: string | null
  uploadedBy: string | null
  headers: string[]
  mapping: ColumnMapping
  defaults: ImportDefaults
  /** E.g. the CSV was not UTF-8, or a column is typed in Shree-Lipi */
  warning: string | null
  /** Columns typed in a legacy (non-Unicode) font: from the Excel font, or guessed for CSV */
  legacyFonts: Record<string, LegacyFont>
  /** Column headings converted from Kruti Dev to Unicode */
  convert: string[]
}

export type LegacyFont = 'krutidev' | 'shreelipi'

export interface ImportRow {
  line: number
  status: RowStatus
  description?: string
  languageCode?: string
  /** Marathi / Hindi typed in English letters */
  romanized?: boolean
  /** India time, YYYY-MM-DDTHH:mm */
  receivedAt?: string | null
  citizenName?: string | null
  /** Masked unless the user may see contact details */
  citizenMobile?: string | null
  placeText?: string | null
  place?: {
    code: string
    name: string | null
    how: 'exact' | 'contains' | 'fuzzy' | 'chosen' | 'default'
    score?: number
  } | null
  category?: {
    code: string
    name: string
    how: 'column' | 'keyword' | 'chosen' | 'default'
    keyword: string | null
  } | null
  duplicateOf?: string
  problems: string[]
  notes: string[]
  ticketNo?: string | null
}

export type RowCounts = Record<RowStatus, number>

export interface UploadedImport extends ImportBatch {
  sample: Record<string, unknown>[]
  /** The sample values of each column with English letters, as they read converted from Kruti Dev */
  sampleConverted: Record<string, string[]>
  fields: Record<ImportField, string>
}

export interface CheckedImport extends ImportBatch {
  counts: RowCounts
  rows: ImportRow[]
}

export type ImportDetail = UploadedImport & CheckedImport

export interface PreviewInput {
  mapping: ColumnMapping
  defaults: ImportDefaults
  fixes: Record<number, RowFix>
  convert: string[]
}

// ---------------------------------------------------------------------------
// Service and hooks
// ---------------------------------------------------------------------------

export const importsService = {
  list: () => apiClient.get<ImportSummary[]>('/imports'),
  get: (id: number) => apiClient.get<ImportDetail>(`/imports/${id}`),
  upload: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return apiClient.post<UploadedImport>('/imports', form)
  },
  preview: (id: number, input: PreviewInput) =>
    apiClient.post<CheckedImport>(`/imports/${id}/preview`, input),
  commit: (id: number, includeDuplicates: boolean) =>
    apiClient.post<ImportBatch & { imported: { line: number; ticketNo: string }[] }>(
      `/imports/${id}/commit`,
      { includeDuplicates },
    ),
}

export const importKeys = {
  list: ['imports', 'list'] as const,
  detail: (id: number) => ['imports', 'detail', id] as const,
}

export const useImports = () =>
  useQuery({ queryKey: importKeys.list, queryFn: importsService.list })

export const useImport = (id: number | null) =>
  useQuery({
    queryKey: importKeys.detail(id ?? 0),
    queryFn: () => importsService.get(id!),
    enabled: id !== null,
  })

export function useImportMutations() {
  const queryClient = useQueryClient()
  const refreshList = () => void queryClient.invalidateQueries({ queryKey: importKeys.list })
  return {
    upload: useMutation({ mutationFn: importsService.upload, onSuccess: refreshList }),
    preview: useMutation({
      mutationFn: ({ id, input }: { id: number; input: PreviewInput }) =>
        importsService.preview(id, input),
      onSuccess: refreshList,
    }),
    commit: useMutation({
      mutationFn: ({ id, includeDuplicates }: { id: number; includeDuplicates: boolean }) =>
        importsService.commit(id, includeDuplicates),
      onSuccess: (saved) => {
        refreshList()
        void queryClient.invalidateQueries({ queryKey: importKeys.detail(saved.id) })
        void queryClient.invalidateQueries({ queryKey: ['complaints', 'list'] })
        void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      },
    }),
  }
}
