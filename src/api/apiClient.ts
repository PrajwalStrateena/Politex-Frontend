import axios from 'axios'
import { env } from '@/lib/env'

const TOKEN_KEY = 'access_token'

/**
 * The single error shape the rest of the app sees. Whatever goes wrong on the
 * wire (HTTP error, timeout, offline), the client converts it to an ApiError so
 * API files, hooks and components never deal with axios types.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }

  get isUnauthorized() {
    return this.status === 401
  }

  get isNotFound() {
    return this.status === 404
  }

  get isValidation() {
    return this.status === 400 || this.status === 422
  }
}

/** Standard paginated envelope returned by list endpoints. */
export interface Paginated<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
}

interface ErrorBody {
  message?: string
  code?: string
  details?: unknown
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (axios.isAxiosError<ErrorBody>(error)) {
    if (error.response) {
      const body = error.response.data
      return new ApiError(
        body?.message ?? error.message,
        error.response.status,
        body?.code ?? 'HTTP_ERROR',
        body?.details,
      )
    }
    if (error.code === 'ECONNABORTED') {
      return new ApiError('The server took too long to respond.', 0, 'TIMEOUT')
    }
    return new ApiError('Cannot reach the server. Check your connection.', 0, 'NETWORK')
  }

  return new ApiError(error instanceof Error ? error.message : 'Unexpected error', 0, 'UNKNOWN')
}

const http = axios.create({
  baseURL: env.VITE_API_BASE_URL,
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = toApiError(error)
    if (apiError.isUnauthorized) localStorage.removeItem(TOKEN_KEY)
    return Promise.reject(apiError)
  },
)

/**
 * The one HTTP client for the app. Every `xxxApi.ts` file calls these — never
 * axios directly — so auth headers, timeouts and error handling apply
 * to every request. Each method resolves to the response body.
 */
export const apiClient = {
  get: <T>(endpoint: string, params?: object) =>
    http.get<T>(endpoint, { params }).then((res) => res.data),

  post: <T>(endpoint: string, body?: unknown) =>
    http.post<T>(endpoint, body).then((res) => res.data),

  put: <T>(endpoint: string, body?: unknown) => http.put<T>(endpoint, body).then((res) => res.data),

  patch: <T>(endpoint: string, body?: unknown) =>
    http.patch<T>(endpoint, body).then((res) => res.data),

  delete: <T>(endpoint: string) => http.delete<T>(endpoint).then((res) => res.data),
}
