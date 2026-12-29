import axios from 'axios'
import { env } from '@/lib/env'

/** Fired when the server says the session has ended; the auth gate then shows the sign-in page */
export const UNAUTHORIZED_EVENT = 'politex:unauthorized'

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
      // 502/504 from the dev proxy or a reverse proxy, with no body from the API: the API is not running
      if (!body?.message && [502, 503, 504].includes(error.response.status)) {
        return new ApiError(
          'The Politex server is not running or not reachable. Start the backend, then try again.',
          error.response.status,
          'SERVER_DOWN',
        )
      }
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

// The session lives in an httpOnly cookie the browser sends by itself; the page never sees the token.
http.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = toApiError(error)
    const url = String((error as { config?: { url?: string } }).config?.url ?? '')
    if (apiError.isUnauthorized && !url.startsWith('/auth/')) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    return Promise.reject(apiError)
  },
)

/**
 * The one HTTP client for the app. Every `xxxApi.ts` file calls these — never
 * axios directly — so the session cookie, timeouts and error handling apply
 * to every request. Each method resolves to the response body.
 */
export const apiClient = {
  get: <T>(endpoint: string, params?: object) =>
    http.get<T>(endpoint, { params }).then((res) => res.data),

  // A file upload must not go as JSON (axios would turn the FormData into JSON); the browser
  // then sets multipart/form-data with its boundary
  post: <T>(endpoint: string, body?: unknown) =>
    http
      .post<T>(endpoint, body, {
        headers: body instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
      })
      .then((res) => res.data),

  put: <T>(endpoint: string, body?: unknown) => http.put<T>(endpoint, body).then((res) => res.data),

  patch: <T>(endpoint: string, body?: unknown) =>
    http.patch<T>(endpoint, body).then((res) => res.data),

  delete: <T>(endpoint: string) => http.delete<T>(endpoint).then((res) => res.data),
}
