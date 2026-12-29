import { useQuery } from '@tanstack/react-query'
import { env } from '@/lib/env'
import { ApiError, apiClient, UNAUTHORIZED_EVENT } from './apiClient'

export type ChatMode = 'assistant' | 'analysis' | 'narrative'
export type ReplyLanguage = 'auto' | 'mr' | 'hi' | 'en'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatRequest {
  mode: ChatMode
  language: ReplyLanguage
  messages: ChatMessage[]
}

export interface ChatConfig {
  /** False when Politex-Backend has no LLM API key yet */
  configured: boolean
  providers: string[]
  constituency: string
  modes: { id: ChatMode; label: string; description: string }[]
}

export interface StreamResult {
  provider: string
  model: string
  /** What was removed before the question left the office, e.g. ["1 mobile number"] */
  redacted: string[]
}

/** A YouTube video linked in the conversation, as the assistant read it */
export interface LinkedVideo {
  title: string
  url: string
  /** False: it could not be watched (private, removed…); `error` says why */
  read: boolean
  error?: string | null
}

type StreamEvent =
  | { type: 'status'; text: string }
  | { type: 'videos'; videos: LinkedVideo[] }
  | { type: 'delta'; text: string }
  | { type: 'done'; provider: string; model: string; redacted?: string[] }
  | { type: 'error'; message: string }

export const chatKeys = { config: ['chat', 'config'] as const }

export const useChatConfig = () =>
  useQuery({
    queryKey: chatKeys.config,
    queryFn: () => apiClient.get<ChatConfig>('/chat/config'),
    retry: false,
  })

/**
 * Ask the assistant and receive the answer as it is written (Server-Sent
 * Events from POST /chat/stream). axios can't read a streaming response body
 * in the browser, so this one call uses fetch and maps failures to ApiError
 * like apiClient does.
 */
export async function streamChat(
  request: ChatRequest,
  {
    onDelta,
    onStatus,
    onVideos,
    signal,
  }: {
    onDelta: (text: string) => void
    /** e.g. while a linked YouTube video is being watched */
    onStatus?: (text: string) => void
    onVideos?: (videos: LinkedVideo[]) => void
    signal?: AbortSignal
  },
): Promise<StreamResult> {
  let response: Response
  try {
    response = await fetch(`${env.VITE_API_BASE_URL}/chat/stream`, {
      method: 'POST',
      // Same-origin: the browser sends the session cookie
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError('Cannot reach the server. Is Politex-Backend running?', 0, 'NETWORK')
  }

  if (response.status === 401) window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
  if (!response.ok || !response.body) {
    const body = (await response.json().catch(() => null)) as { detail?: unknown } | null
    const detail = typeof body?.detail === 'string' ? body.detail : response.statusText
    throw new ApiError(detail || 'Request failed', response.status, 'HTTP_ERROR', body?.detail)
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  let result: StreamResult = { provider: '', model: '', redacted: [] }

  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += value
    // Events are separated by a blank line; keep any incomplete tail for the next chunk
    const events = buffer.split('\n\n')
    buffer = events.pop() ?? ''
    for (const raw of events) {
      const data = raw
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trim())
        .join('')
      if (!data) continue
      const event = JSON.parse(data) as StreamEvent
      if (event.type === 'delta') onDelta(event.text)
      else if (event.type === 'status') onStatus?.(event.text)
      else if (event.type === 'videos') onVideos?.(event.videos)
      else if (event.type === 'done')
        result = { provider: event.provider, model: event.model, redacted: event.redacted ?? [] }
      else throw new ApiError(event.message, 503, 'LLM_UNAVAILABLE')
    }
  }
  return result
}
