import { useQuery } from '@tanstack/react-query'
import { apiClient } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/ai.py
// ---------------------------------------------------------------------------

export type AiLanguage = 'mr' | 'hi' | 'en'

export const AI_LANGUAGES: { value: AiLanguage; label: string }[] = [
  { value: 'mr', label: 'मराठी' },
  { value: 'hi', label: 'हिन्दी' },
  { value: 'en', label: 'English' },
]

export interface AiStatus {
  /** Any model set up */
  available: boolean
  /** A model that may see complaint text (on this computer, unless the office allowed cloud) */
  citizenData: boolean
  cloudForCitizenData: boolean
  providers: { name: string; model: string; private: boolean }[]
}

export interface AiText {
  text: string
  /** Stored in the suggestions queue: report what was done with it (aiService.decide) */
  suggestionId?: number
  provider: string
  /** Ran on this computer: nothing left the office */
  private: boolean
}

export interface AiSuggestion {
  category: string | null
  priority: string | null
  summary: string | null
  /** The model's own confidence in the category, 0 to 1 */
  confidence: number | null
  suggestionId: number
  provider: string
  private: boolean
}

export const aiService = {
  status: () => apiClient.get<AiStatus>('/ai/status'),
  suggest: (description: string) =>
    apiClient.post<AiSuggestion>('/ai/complaint/suggest', { description }),
  complaintReply: (ticket: string, language: AiLanguage) =>
    apiClient.post<AiText>(`/ai/complaint/${encodeURIComponent(ticket)}/reply`, { language }),
  eventMessage: (id: number, kind: 'wishes' | 'thanks', language: AiLanguage) =>
    apiClient.post<AiText>(`/ai/event/${id}/message`, { kind, language }),
  briefing: (language: AiLanguage, ward?: string) =>
    apiClient.post<AiText & { generatedAt: string }>('/ai/briefing', { language, ward }),
  /** What staff did with a suggestion: used as it was, used after editing, or not used */
  decide: (id: number, outcome: AiOutcome, text?: string) =>
    apiClient.post<{ id: number; outcome: AiOutcome }>(`/ai/suggestions/${id}/decision`, {
      outcome,
      text,
    }),
}

export type AiOutcome = 'ACCEPTED' | 'EDITED' | 'REJECTED'

export const aiKeys = { status: ['ai', 'status'] as const }

/** What AI is set up; the AI buttons hide when nothing is. Changes only when the server restarts. */
export const useAiStatus = () =>
  useQuery({ queryKey: aiKeys.status, queryFn: aiService.status, staleTime: 5 * 60_000 })
