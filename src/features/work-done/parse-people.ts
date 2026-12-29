import type { Beneficiary } from '@/api/workDoneApi'

/** "Name, mobile" or "Name mobile" per line, as pasted from WhatsApp or Excel */
export function parsePeople(text: string): Beneficiary[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const digits = line.match(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/)
      const mobile = digits ? digits[0].replace(/\D/g, '').slice(-10) : ''
      const name = (digits ? line.replace(digits[0], '') : line)
        .replace(/[\t,;|]+/g, ' ')
        .replace(/^\d+[.)]\s*/, '')
        .replace(/\s+/g, ' ')
        .trim()
      return { name, mobile }
    })
    .filter((p) => p.name.length >= 2)
}
