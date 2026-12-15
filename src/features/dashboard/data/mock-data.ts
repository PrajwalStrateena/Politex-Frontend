import type {
  AgendaItem,
  Alert,
  CandidateKey,
  District,
  Issue,
  Kpi,
  NewsItem,
  PollPoint,
} from '../types'

// Sample data for the command-center dashboard. Replace with API-backed queries
// (see src/api/ and the README) once the data services are available.

export const ELECTION_DATE = new Date('2027-05-04T00:00:00')

export const candidates: { key: CandidateKey; label: string; color: string }[] = [
  { key: 'you', label: 'You', color: 'var(--color-series-1)' },
  { key: 'oppA', label: 'Opponent A', color: 'var(--color-series-2)' },
  { key: 'oppB', label: 'Opponent B', color: 'var(--color-series-3)' },
]

// Deterministic pseudo-random walk so the sample data is stable between renders
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

function walk(seed: number, start: number, drift: number, length: number, spread = 1.2) {
  const rand = seeded(seed)
  const values: number[] = []
  let v = start
  for (let i = 0; i < length; i++) {
    v += drift + (rand() - 0.5) * spread
    values.push(Math.round(v * 10) / 10)
  }
  return values
}

const WEEKS = 26
const today = new Date('2026-12-07T00:00:00')

const youSeries = walk(7, 39, 0.3, WEEKS)
const oppASeries = walk(13, 42, -0.08, WEEKS)
const oppBSeries = walk(29, 15, -0.03, WEEKS, 0.8)

export const pollHistory: PollPoint[] = Array.from({ length: WEEKS }, (_, i) => ({
  date: new Date(today.getTime() - (WEEKS - 1 - i) * 7 * 86_400_000),
  you: youSeries[i] ?? 0,
  oppA: oppASeries[i] ?? 0,
  oppB: oppBSeries[i] ?? 0,
}))

const latest = pollHistory.at(-1)!
const previous = pollHistory.at(-2)!

export const kpis: Kpi[] = [
  {
    label: 'Poll average',
    value: `${latest.you.toFixed(1)}%`,
    delta: Math.round((latest.you - previous.you) * 10) / 10,
    deltaLabel: 'vs last week',
    upIsGood: true,
    unit: 'pts',
    trend: pollHistory.slice(-12).map((p) => p.you),
  },
  {
    label: 'Lead over nearest rival',
    value: `${latest.you - latest.oppA >= 0 ? '+' : ''}${(latest.you - latest.oppA).toFixed(1)}`,
    delta: Math.round((latest.you - latest.oppA - (previous.you - previous.oppA)) * 10) / 10,
    deltaLabel: 'vs last week',
    upIsGood: true,
    unit: 'pts',
    trend: pollHistory.slice(-12).map((p) => p.you - p.oppA),
  },
  {
    label: 'Approval rating',
    value: '52.4%',
    delta: 1.6,
    deltaLabel: 'vs last month',
    upIsGood: true,
    unit: 'pts',
    trend: walk(41, 48, 0.35, 12, 0.9),
  },
  {
    label: 'Net media sentiment',
    value: '+14',
    delta: -3,
    deltaLabel: 'vs 7-day avg',
    upIsGood: true,
    trend: walk(53, 18, -0.3, 12, 3),
  },
  {
    label: 'Funds raised',
    value: '$4.2M',
    delta: 8.3,
    deltaLabel: 'vs last month',
    upIsGood: true,
    unit: '%',
    trend: walk(61, 2.4, 0.15, 12, 0.1),
  },
  {
    label: 'Active volunteers',
    value: '2,384',
    delta: 112,
    deltaLabel: 'this week',
    upIsGood: true,
    trend: walk(67, 1700, 55, 12, 60),
  },
]

export const districts: District[] = [
  {
    name: 'District 1',
    region: 'North',
    share: 54.2,
    margin: 11.8,
    swing: 2.1,
    turnout: 68,
    rating: 'safe',
  },
  {
    name: 'District 2',
    region: 'North',
    share: 47.9,
    margin: 4.3,
    swing: 1.4,
    turnout: 63,
    rating: 'lean',
  },
  {
    name: 'District 3',
    region: 'Central',
    share: 44.1,
    margin: 0.8,
    swing: 3.2,
    turnout: 59,
    rating: 'tossup',
  },
  {
    name: 'District 4',
    region: 'Central',
    share: 41.6,
    margin: -2.7,
    swing: -0.9,
    turnout: 61,
    rating: 'atRisk',
  },
  {
    name: 'District 5',
    region: 'East',
    share: 50.3,
    margin: 7.9,
    swing: 0.6,
    turnout: 66,
    rating: 'safe',
  },
  {
    name: 'District 6',
    region: 'East',
    share: 43.0,
    margin: -1.2,
    swing: 1.8,
    turnout: 57,
    rating: 'tossup',
  },
  {
    name: 'District 7',
    region: 'South',
    share: 38.4,
    margin: -6.5,
    swing: -2.3,
    turnout: 54,
    rating: 'atRisk',
  },
  {
    name: 'District 8',
    region: 'West',
    share: 46.7,
    margin: 3.1,
    swing: 0.2,
    turnout: 62,
    rating: 'lean',
  },
]

export const issues: Issue[] = [
  { name: 'Cost of living', share: 61, change: 4 },
  { name: 'Jobs & economy', share: 48, change: 1 },
  { name: 'Healthcare', share: 39, change: -2 },
  { name: 'Housing', share: 34, change: 6 },
  { name: 'Public safety', share: 27, change: -1 },
  { name: 'Education', share: 22, change: 0 },
  { name: 'Infrastructure', share: 17, change: 2 },
]

export const news: NewsItem[] = [
  {
    time: '09:42',
    source: 'Regional Daily',
    headline: 'Infrastructure plan draws support from local business council',
    sentiment: 'positive',
    region: 'North',
  },
  {
    time: '09:15',
    source: 'Broadcast',
    headline: 'Opponent A unveils tax proposal ahead of televised debate',
    sentiment: 'neutral',
  },
  {
    time: '08:51',
    source: 'Social',
    headline: 'Spike in criticism over water-supply delays in District 7',
    sentiment: 'negative',
    region: 'South',
  },
  {
    time: '08:20',
    source: 'Wire',
    headline: 'New survey shows tightening race in central districts',
    sentiment: 'neutral',
    region: 'Central',
  },
  {
    time: '07:58',
    source: 'Op-ed',
    headline: 'Editorial board praises housing affordability commitments',
    sentiment: 'positive',
  },
  {
    time: '07:12',
    source: 'Regional Daily',
    headline: 'Questions raised about campaign event costs in East region',
    sentiment: 'negative',
    region: 'East',
  },
]

export const alerts: Alert[] = [
  {
    level: 'critical',
    title: 'Negative sentiment surge — District 7',
    detail: 'Mentions up 38% in 6h, driven by water-supply complaints.',
    time: '08:55',
  },
  {
    level: 'warning',
    title: 'Opponent A ad buy detected',
    detail: 'Estimated $310K TV + digital placement in Central region.',
    time: '08:30',
  },
  {
    level: 'warning',
    title: 'Finance report due in 3 days',
    detail: 'Quarterly contribution filing closes Dec 10.',
    time: '07:00',
  },
  {
    level: 'good',
    title: 'Volunteer target reached — North',
    detail: '1,000 door-knocks completed ahead of schedule.',
    time: '06:45',
  },
]

export const agenda: AgendaItem[] = [
  { time: '08:00', title: 'Daily strategy briefing', location: 'Campaign HQ', kind: 'internal' },
  {
    time: '10:30',
    title: 'Town hall — small business owners',
    location: 'District 3',
    kind: 'event',
  },
  { time: '13:00', title: 'Radio interview', location: 'Studio, Central', kind: 'media' },
  {
    time: '15:30',
    title: 'Site visit — water treatment plant',
    location: 'District 7',
    kind: 'event',
  },
  { time: '18:00', title: 'Donor dinner', location: 'East region', kind: 'internal' },
  { time: '20:00', title: 'Debate prep', location: 'Campaign HQ', kind: 'internal' },
]

export const tickerItems: { label: string; value: string; delta: number }[] = [
  { label: 'POLL AVG', value: `${latest.you.toFixed(1)}%`, delta: latest.you - previous.you },
  { label: 'OPP A', value: `${latest.oppA.toFixed(1)}%`, delta: latest.oppA - previous.oppA },
  { label: 'OPP B', value: `${latest.oppB.toFixed(1)}%`, delta: latest.oppB - previous.oppB },
  { label: 'APPROVAL', value: '52.4%', delta: 1.6 },
  { label: 'SENTIMENT', value: '+14', delta: -3 },
  { label: 'FUNDS', value: '$4.2M', delta: 8.3 },
  { label: 'VOLUNTEERS', value: '2,384', delta: 112 },
  { label: 'D3 MARGIN', value: '+0.8', delta: 3.2 },
  { label: 'D7 MARGIN', value: '-6.5', delta: -2.3 },
  { label: 'SHARE OF VOICE', value: '41%', delta: 2.0 },
]
