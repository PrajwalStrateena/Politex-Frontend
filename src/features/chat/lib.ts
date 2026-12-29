import { Landmark, Megaphone, ScanSearch } from 'lucide-react'
import type { ChatMode } from '@/api/chatApi'

/** The icon of each assistant mode */
export const MODE_ICON: Record<ChatMode, typeof Landmark> = {
  assistant: Landmark,
  analysis: ScanSearch,
  narrative: Megaphone,
}

/** How many [verify: …] placeholders a reply has: facts to check before publishing */
export const countVerify = (text: string) => (text.match(/\[verify:[^\]]*\]/g) ?? []).length

/** Saves text as a Markdown file in the browser */
export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
