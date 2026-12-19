import type { ChatMode } from '@/api/chatApi'

/** Example prompts shown on an empty conversation, per mode; {constituency} is filled from the database */
export const STARTERS: Record<ChatMode, string[]> = {
  assistant: [
    'लाडकी बहीण योजनेचा हप्ता मिळाला नाही तर नागरिकाने काय करावे?',
    'What documents are needed to correct a 7/12 extract, and which office handles it?',
    'रेशन कार्डमध्ये नवीन नाव कसे जोडायचे?',
  ],
  analysis: [
    "Analyse farmers' anger over irregular canal water rotation in {constituency}.",
    'जल जीवन मिशनची कामे रखडल्याचा मुद्दा: परिणाम आणि उपाय',
    'Analyse youth unemployment as an issue in {constituency} ahead of the ZP elections.',
  ],
  narrative: [
    'Write a Marathi Facebook post announcing that a village road repair has been completed.',
    'Draft a two-minute Marathi opening speech for this Sunday’s Janata Darbar.',
    'Write a WhatsApp message inviting citizens to a free health camp on Sunday.',
  ],
}

/** Mode labels used until /chat/config answers (or if the backend is down) */
export const MODE_FALLBACK: { id: ChatMode; label: string; description: string }[] = [
  {
    id: 'assistant',
    label: 'Assistant',
    description: 'Questions about governance, schemes, procedures and the constituency.',
  },
  {
    id: 'analysis',
    label: 'Issue analysis',
    description:
      'Break a political question or issue into stakeholders, sentiment, risks and actions.',
  },
  {
    id: 'narrative',
    label: 'Narrative & messaging',
    description: 'Draft speeches, social posts, press notes and WhatsApp messages.',
  },
]
