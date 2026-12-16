import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ChatMode, ReplyLanguage } from '@/api/chatApi'
import { preferenceStorage } from '@/lib/storage'

export interface ChatTurn {
  id: string
  role: 'user' | 'assistant'
  content: string
  mode: ChatMode
  /** Which model answered, e.g. "Gemini · gemini-flash-latest" */
  source?: string
  error?: boolean
}

interface ChatState {
  turns: ChatTurn[]
  mode: ChatMode
  language: ReplyLanguage
  addTurn: (turn: ChatTurn) => void
  updateTurn: (id: string, patch: Partial<ChatTurn>) => void
  clear: () => void
  setMode: (mode: ChatMode) => void
  setLanguage: (language: ReplyLanguage) => void
}

/** The assistant conversation; kept for the browser session so it survives navigation. */
export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      turns: [],
      mode: 'assistant',
      language: 'auto',
      addTurn: (turn) => set((s) => ({ turns: [...s.turns, turn] })),
      updateTurn: (id, patch) =>
        set((s) => ({ turns: s.turns.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
      clear: () => set({ turns: [] }),
      setMode: (mode) => set({ mode }),
      setLanguage: (language) => set({ language }),
    }),
    { name: 'chat', storage: preferenceStorage },
  ),
)
