export type CandidateKey = 'you' | 'oppA' | 'oppB'

export type Rating = 'safe' | 'lean' | 'tossup' | 'atRisk'

export type Sentiment = 'positive' | 'neutral' | 'negative'

export type AlertLevel = 'critical' | 'warning' | 'good'

export interface PollPoint {
  date: Date
  you: number
  oppA: number
  oppB: number
}

export interface Kpi {
  label: string
  value: string
  delta: number
  deltaLabel: string
  /** Whether an increase is good news for the campaign */
  upIsGood: boolean
  unit?: string
  trend: number[]
}

export interface District {
  name: string
  region: string
  share: number
  /** Percentage-point margin vs nearest rival; negative = trailing */
  margin: number
  swing: number
  turnout: number
  rating: Rating
}

export interface Issue {
  name: string
  /** Share of voters naming this a top-3 issue */
  share: number
  change: number
}

export interface NewsItem {
  time: string
  source: string
  headline: string
  sentiment: Sentiment
  region?: string
}

export interface Alert {
  level: AlertLevel
  title: string
  detail: string
  time: string
}

export interface AgendaItem {
  time: string
  title: string
  location: string
  kind: 'event' | 'media' | 'internal'
}
