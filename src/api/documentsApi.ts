import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from './apiClient'
import { env } from '@/lib/env'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/documents.py
// ---------------------------------------------------------------------------

export type DocType = 'VOTER_ROLL' | 'FORM20' | 'TABLE'
export type DocStatus = 'UPLOADED' | 'READING' | 'READ' | 'STOPPED' | 'SAVED'
/** TEXT: the PDF has real text; LEGACY: Kruti Dev text, converted; IMAGE: a scanned page read as a picture */
export type PageRoute = 'TEXT' | 'LEGACY' | 'IMAGE'
export type RecordStatus = 'CHECK' | 'OK' | 'EDITED' | 'SKIP'

export interface DocConfig {
  types: {
    code: DocType
    name: string
    /** Holds personal data: read only on this computer unless the office allows a paid cloud model */
    personal: boolean
    provider: string | null
    private: boolean
    available: boolean
  }[]
  elections: { id: number; type: 'AC' | 'PC'; year: number; name: string }[]
  maxPages: number
  maxMb: number
  priceInUsdPerM: number
  priceOutUsdPerM: number
  usdToInr: number
  cloudForPersonal: boolean
}

export interface DocCheck {
  name: string
  ok: boolean
  detail: string
}

export interface CandidateMatch {
  column: number
  votes: number
  position: number | null
  resultName: string | null
  resultVotes: number | null
}

export interface DocSummary {
  records: number
  toCheck: number
  pagesFailed: number
  pagesPending: number
  statusCounts: Partial<Record<RecordStatus, number>>
  checks: DocCheck[]
  // Voter roll
  partNo?: number | null
  section?: string | null
  /** Voters per section, from the section printed on each voter's page */
  sections?: { name: string; voters: number }[]
  /** Voters whose box the strip cut split in two, joined back into one record */
  joined?: number
  // Form 20
  candidates?: string[]
  columnTotals?: number[]
  notaTotal?: number
  booths?: number
  mapping?: CandidateMatch[]
  // Table
  columns?: string[]
}

export interface DocSummaryRow {
  id: number
  fileName: string
  docType: DocType
  pageCount: number
  status: DocStatus
  costInr: number
  savedRows: number | null
  createdAt: string
  uploadedByName: string | null
  records: number
  toCheck: number
}

export interface DocPage {
  pageNo: number
  route: PageRoute
  status: 'PENDING' | 'DONE' | 'FAILED'
  kind: 'COVER' | 'DATA' | 'OTHER' | null
  provider: string | null
  tries: number
  error: string | null
}

export interface DocDetail {
  id: number
  fileName: string
  docType: DocType
  pageCount: number
  status: DocStatus
  electionId: number | null
  doubleCheck: boolean
  tokensIn: number
  tokensOut: number
  costInr: number
  savedRows: number | null
  error: string | null
  summary: DocSummary | null
  createdAt: string
  finishedAt: string | null
  savedAt: string | null
  uploadedByName: string | null
  /** True while the server is reading pages */
  reading: boolean
  /** Records by status, counted now (the summary is from the last check) */
  statusCounts: Partial<Record<RecordStatus, number>>
  toCheck: number
  /** Form 20: the candidates of the chosen election, to match with the sheet's columns */
  electionCandidates: { position: number; name: string; votes: number }[]
  pages: DocPage[]
  routes: Partial<Record<PageRoute, number>>
  pagesDone: number
  pagesFailed: number
  /** For the pages not yet read (or all pages once read) */
  estimate: {
    calls: number
    tokensIn: number
    tokensOut: number
    costInr: number
    provider: string | null
    private: boolean
  }
}

export interface VoterData {
  serial: number | null
  epic: string | null
  name: string | null
  relation: 'FATHER' | 'HUSBAND' | 'MOTHER' | 'OTHER' | null
  relationLabel?: string | null
  relativeName: string | null
  houseNo: string | null
  age: number | null
  gender: 'M' | 'F' | 'T' | null
  deleted: boolean
  partial: boolean
  /** Fields the second reading saw differently (null: not found the second time) */
  secondReading?: Record<string, unknown> | null
}

export interface Form20Data {
  kind: 'booth' | 'postal' | 'total' | 'other'
  serial: number | null
  boothNo: string | null
  votes: (number | null)[]
  columns: number
  totalValid: number | null
  rejected: number | null
  nota: number | null
  total: number | null
  tendered: number | null
  secondReading?: Record<string, unknown> | null
}

export interface TableData {
  cells: (string | null)[]
  columns: number
}

export interface DocRecord<T = VoterData | Form20Data | TableData> {
  id: number
  pageNo: number
  seq: number
  data: T
  problems: string[]
  status: RecordStatus
}

export interface DocRecords {
  docType: DocType
  total: number
  page: number
  pageSize: number
  rows: DocRecord[]
}

export interface UploadInput {
  file: File
  docType: DocType
  electionId?: number | null
  doubleCheck: boolean
}

export interface SaveInput {
  /** Needed when a check over the whole document failed */
  acceptFailedChecks?: boolean
  partNo?: number | null
  electionId?: number | null
  mapping?: { column: number; position: number | null }[]
}

// ---------------------------------------------------------------------------
// Service and hooks
// ---------------------------------------------------------------------------

export const documentsService = {
  config: () => apiClient.get<DocConfig>('/documents/config'),
  list: () => apiClient.get<DocSummaryRow[]>('/documents'),
  get: (id: number) => apiClient.get<DocDetail>(`/documents/${id}`),
  upload: ({ file, docType, electionId, doubleCheck }: UploadInput) => {
    const form = new FormData()
    form.append('file', file)
    form.append('docType', docType)
    if (electionId) form.append('electionId', String(electionId))
    form.append('doubleCheck', String(doubleCheck))
    return apiClient.post<DocDetail>('/documents', form)
  },
  read: (id: number, pages?: number[], doubleCheck?: boolean) =>
    apiClient.post<DocDetail>(`/documents/${id}/read`, { pages, doubleCheck }),
  stop: (id: number) => apiClient.post<DocDetail>(`/documents/${id}/stop`),
  records: (
    id: number,
    params: { show: 'check' | 'all'; page: number; pageSize: number; pageNo?: number },
  ) => apiClient.get<DocRecords>(`/documents/${id}/records`, params),
  editRecord: (id: number, recordId: number, body: { data?: object; status: RecordStatus }) =>
    apiClient.patch<DocRecord>(`/documents/${id}/records/${recordId}`, body),
  check: (id: number) => apiClient.post<DocDetail>(`/documents/${id}/check`),
  /** Every record still to check accepted as read; those without a serial or name stay */
  acceptAll: (id: number) =>
    apiClient.post<DocDetail & { accepted: number; left: number }>(
      `/documents/${id}/records/accept-all`,
    ),
  setElection: (id: number, electionId: number) =>
    apiClient.put<DocDetail>(`/documents/${id}/election`, { electionId }),
  save: (id: number, input: SaveInput) => apiClient.post<DocDetail>(`/documents/${id}/save`, input),
  remove: (id: number) => apiClient.delete<void>(`/documents/${id}`),
}

/** Links that the browser opens itself (picture of a page, Excel download); the session cookie goes along */
export const documentUrls = {
  pageImage: (id: number, pageNo: number) =>
    `${env.VITE_API_BASE_URL}/documents/${id}/pages/${pageNo}/image`,
  export: (id: number) => `${env.VITE_API_BASE_URL}/documents/${id}/export`,
}

export const documentKeys = {
  config: ['documents', 'config'] as const,
  list: ['documents', 'list'] as const,
  detail: (id: number) => ['documents', 'detail', id] as const,
  records: (id: number) => ['documents', 'records', id] as const,
}

export const useDocConfig = () =>
  useQuery({ queryKey: documentKeys.config, queryFn: documentsService.config })

export const useDocuments = () =>
  useQuery({ queryKey: documentKeys.list, queryFn: documentsService.list })

/** One document; polled every 3 s while its pages are being read */
export const useDocument = (id: number | null) =>
  useQuery({
    queryKey: documentKeys.detail(id ?? 0),
    queryFn: () => documentsService.get(id!),
    enabled: id !== null,
    refetchInterval: (query) => (query.state.data?.reading ? 3000 : false),
  })

export const useDocRecords = (
  id: number | null,
  params: { show: 'check' | 'all'; page: number; pageSize: number; pageNo?: number },
) =>
  useQuery({
    queryKey: [...documentKeys.records(id ?? 0), params],
    queryFn: () => documentsService.records(id!, params),
    enabled: id !== null,
    placeholderData: keepPreviousData,
  })

export function useDocumentMutations() {
  const queryClient = useQueryClient()
  const refresh = (detail?: DocDetail) => {
    void queryClient.invalidateQueries({ queryKey: documentKeys.list })
    if (detail) {
      queryClient.setQueryData(documentKeys.detail(detail.id), detail)
      void queryClient.invalidateQueries({ queryKey: documentKeys.records(detail.id) })
    }
  }
  return {
    upload: useMutation({ mutationFn: documentsService.upload, onSuccess: refresh }),
    read: useMutation({
      mutationFn: ({
        id,
        pages,
        doubleCheck,
      }: {
        id: number
        pages?: number[]
        doubleCheck?: boolean
      }) => documentsService.read(id, pages, doubleCheck),
      onSuccess: refresh,
    }),
    stop: useMutation({ mutationFn: documentsService.stop, onSuccess: refresh }),
    check: useMutation({ mutationFn: documentsService.check, onSuccess: refresh }),
    acceptAll: useMutation({ mutationFn: documentsService.acceptAll, onSuccess: refresh }),
    setElection: useMutation({
      mutationFn: ({ id, electionId }: { id: number; electionId: number }) =>
        documentsService.setElection(id, electionId),
      onSuccess: refresh,
    }),
    save: useMutation({
      mutationFn: ({ id, input }: { id: number; input: SaveInput }) =>
        documentsService.save(id, input),
      onSuccess: (detail) => {
        refresh(detail)
        void queryClient.invalidateQueries({ queryKey: ['constituency'] })
        // The saved voters show on the Voter roll and Voter map straight away
        void queryClient.invalidateQueries({ queryKey: ['voter-roll'] })
      },
    }),
    editRecord: useMutation({
      mutationFn: ({
        id,
        recordId,
        body,
      }: {
        id: number
        recordId: number
        body: { data?: object; status: RecordStatus }
      }) => documentsService.editRecord(id, recordId, body),
      onSuccess: (_, { id }) => {
        void queryClient.invalidateQueries({ queryKey: documentKeys.records(id) })
        void queryClient.invalidateQueries({ queryKey: documentKeys.detail(id) })
      },
    }),
    remove: useMutation({
      mutationFn: documentsService.remove,
      onSuccess: () => void queryClient.invalidateQueries({ queryKey: documentKeys.list }),
    }),
  }
}
