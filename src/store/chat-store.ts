import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ChatMode, LinkedVideo, ReplyLanguage } from '@/api/chatApi'
import { preferenceStorage } from '@/lib/storage'

export interface ChatTurn {
  id: string
  role: 'user' | 'assistant'
  content: string
  mode: ChatMode
  /** Which model answered, e.g. "Gemini · gemini-flash-latest" */
  source?: string
  error?: boolean
  /** ISO time the turn was written */
  at?: string
  /** What the assistant is doing before the answer starts, e.g. watching a linked video */
  status?: string
  /** YouTube videos the answer is based on */
  videos?: LinkedVideo[]
}

export interface Conversation {
  id: string
  /** The first question, shortened */
  title: string
  mode: ChatMode
  createdAt: string
  updatedAt: string
  turns: ChatTurn[]
}

interface ChatState {
  conversations: Conversation[]
  /** Each mode (tab) has its own open chat; null: a new, empty chat (created when the first question is sent) */
  activeByMode: Record<ChatMode, string | null>
  mode: ChatMode
  language: ReplyLanguage
  /** Starts a conversation with this first turn and makes it active; returns its id */
  start: (turn: ChatTurn) => string
  addTurn: (conversationId: string, turn: ChatTurn) => void
  updateTurn: (conversationId: string, turnId: string, patch: Partial<ChatTurn>) => void
  /** Drops the turns from this one onwards (regenerate, retry) */
  truncate: (conversationId: string, fromTurnId: string) => void
  /** Opens a conversation (switching to its mode), or with null a new chat in the current mode */
  select: (id: string | null) => void
  remove: (id: string) => void
  setMode: (mode: ChatMode) => void
  setLanguage: (language: ReplyLanguage) => void
}

const MAX_CONVERSATIONS = 50
const titleOf = (text: string) => {
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length > 60 ? `${line.slice(0, 57)}…` : line
}

const NONE: Record<ChatMode, string | null> = { assistant: null, analysis: null, narrative: null }

/** The open chat of the current mode */
export const activeIdOf = (s: Pick<ChatState, 'activeByMode' | 'mode'>) => s.activeByMode[s.mode]

const touch = (c: Conversation, turns: ChatTurn[]): Conversation => ({
  ...c,
  turns,
  updatedAt: new Date().toISOString(),
})

/** Assistant conversations; kept for the browser session (sessionStorage) so they survive navigation. */
export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      conversations: [],
      activeByMode: NONE,
      mode: 'assistant',
      language: 'auto',
      start: (turn) => {
        const now = new Date().toISOString()
        const conversation: Conversation = {
          id: crypto.randomUUID(),
          title: titleOf(turn.content),
          mode: turn.mode,
          createdAt: now,
          updatedAt: now,
          turns: [turn],
        }
        set((s) => ({
          conversations: [conversation, ...s.conversations].slice(0, MAX_CONVERSATIONS),
          activeByMode: { ...s.activeByMode, [conversation.mode]: conversation.id },
        }))
        return conversation.id
      },
      addTurn: (conversationId, turn) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === conversationId ? touch(c, [...c.turns, turn]) : c,
          ),
        })),
      updateTurn: (conversationId, turnId, patch) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === conversationId
              ? { ...c, turns: c.turns.map((t) => (t.id === turnId ? { ...t, ...patch } : t)) }
              : c,
          ),
        })),
      truncate: (conversationId, fromTurnId) =>
        set((s) => ({
          conversations: s.conversations.map((c) => {
            if (c.id !== conversationId) return c
            const at = c.turns.findIndex((t) => t.id === fromTurnId)
            return at < 0 ? c : touch(c, c.turns.slice(0, at))
          }),
        })),
      select: (id) =>
        set((s) => {
          const picked = s.conversations.find((c) => c.id === id)
          if (!picked) return { activeByMode: { ...s.activeByMode, [s.mode]: null } }
          return {
            mode: picked.mode,
            activeByMode: { ...s.activeByMode, [picked.mode]: picked.id },
          }
        }),
      remove: (id) =>
        set((s) => ({
          conversations: s.conversations.filter((c) => c.id !== id),
          activeByMode: Object.fromEntries(
            Object.entries(s.activeByMode).map(([m, a]) => [m, a === id ? null : a]),
          ) as Record<ChatMode, string | null>,
        })),
      setMode: (mode) => set({ mode }),
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'chat',
      version: 3,
      storage: preferenceStorage,
      // Version 1 kept one conversation as `turns`; version 2 one open chat for every mode (`activeId`)
      migrate: (persisted, version) => {
        const old = persisted as Partial<ChatState> & {
          turns?: ChatTurn[]
          activeId?: string | null
        }
        if (version === 2) {
          const open = old.conversations?.find((c) => c.id === old.activeId)
          return {
            ...old,
            activeByMode: open ? { ...NONE, [open.mode]: open.id } : NONE,
          } as ChatState
        }
        if (version < 2 && old.turns?.length) {
          const first = old.turns.find((t) => t.role === 'user')
          const now = new Date().toISOString()
          const id = crypto.randomUUID()
          const mode = first?.mode ?? 'assistant'
          return {
            mode,
            language: old.language ?? 'auto',
            activeByMode: { ...NONE, [mode]: id },
            conversations: [
              {
                id,
                title: titleOf(first?.content ?? 'Conversation'),
                mode: first?.mode ?? 'assistant',
                createdAt: now,
                updatedAt: now,
                turns: old.turns,
              },
            ],
          }
        }
        return persisted as ChatState
      },
    },
  ),
)
