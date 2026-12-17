import { alertKeys, type Alert } from '@/api/alertsApi'
import type { Paginated } from '@/api/apiClient'
import {
  constituencyKeys,
  type ConstituencyProfile,
  type ElectionDetail,
  type ElectionSummary,
  type Representative,
  type Segment,
} from '@/api/constituencyApi'
import {
  dashboardKeys,
  type DashboardSummary,
  type NeedsAction,
  type NeedsActionItem,
} from '@/api/dashboardApi'

// Real Sangamner figures (from Politex-Backend, sources retrieved 16 Dec 2026), trimmed for tests

const eci = {
  id: 6,
  title: 'General Election to Assembly Constituencies, Nov 2024: Sangamner',
  publisher: 'Election Commission of India',
  url: 'https://results.eci.gov.in/ResultAcGenNov2024/candidateswise-S13217.htm',
  retrievedOn: '2026-12-16',
  notes: null,
}

export const profile: ConstituencyProfile = {
  code: 'AC-217',
  acNumber: 217,
  name: { en: 'Sangamner', hi: 'संगमनेर', mr: 'संगमनेर' },
  district: 'Ahilyanagar',
  districtMr: 'अहिल्यानगर',
  lokSabha: 'Shirdi (SC)',
  state: 'Maharashtra',
  reservation: 'General',
  mla: {
    name: 'Amol Khatal-Patil',
    party: 'SHS',
    partyName: 'Shiv Sena',
    electedIn: 2024,
    notes: null,
  },
  mp: {
    name: 'Bhausaheb Rajaram Wakchaure',
    party: 'SS(UBT)',
    partyName: 'Shiv Sena (Uddhav Balasaheb Thackeray)',
    electedIn: 2024,
    notes: null,
  },
  areaCovered: null,
  facts: [
    {
      key: 'ac_electors_2024',
      label: 'Registered electors',
      area: '217 Sangamner AC',
      value: 289934,
      text: null,
      unit: null,
      year: 2024,
      sourceId: 6,
    },
  ],
  sources: [eci],
}

const khatal = {
  position: 1,
  name: 'Amol Khatal-Patil',
  party: 'SHS',
  partyName: 'Shiv Sena',
  votes: 112386,
  isWinner: true,
  share: 51.29,
}
const thorat = {
  position: 2,
  name: 'Balasaheb Thorat',
  party: 'INC',
  partyName: 'Indian National Congress',
  votes: 101826,
  isWinner: false,
  share: 46.47,
}

const ac2024 = {
  id: 1,
  type: 'AC' as const,
  constituencyNo: 217,
  constituency: 'Sangamner',
  reservation: 'GEN',
  year: 2024,
  electors: 289934,
  votesPolled: 220581,
  validVotes: 219111,
  turnout: 76.08,
  margin: 10560,
  seats: 1,
  notes: null,
  sourceId: 6,
}

export const assemblyElections: ElectionSummary[] = [
  { ...ac2024, winners: [khatal], runnerUp: thorat },
  {
    ...ac2024,
    id: 2,
    year: 2019,
    turnout: 72.05,
    margin: 62252,
    winners: [{ ...thorat, position: 1, isWinner: true, share: 64.95 }],
    runnerUp: null,
  },
]

export const assembly2024: ElectionDetail = {
  ...ac2024,
  candidates: [
    khatal,
    thorat,
    {
      position: 3,
      name: 'Abdulaziz Ahmedsharif Vohara',
      party: 'VBA',
      partyName: 'Vanchit Bahujan Aghadi',
      votes: 2069,
      isWinner: false,
      share: 0.94,
    },
  ],
  otherVotes: 1360,
  source: eci,
}

export const lokSabhaElections: ElectionSummary[] = [
  {
    ...ac2024,
    id: 16,
    type: 'PC',
    constituencyNo: null,
    constituency: 'Shirdi',
    year: 2024,
    turnout: 63.12,
    margin: 50529,
    winners: [
      {
        position: 1,
        name: 'Bhausaheb Rajaram Wakchaure',
        party: 'SS(UBT)',
        partyName: 'Shiv Sena (Uddhav Balasaheb Thackeray)',
        votes: 476900,
        isWinner: true,
        share: 45,
      },
    ],
    runnerUp: null,
  },
]

export const mlas: Representative[] = [
  {
    office: 'MLA',
    year: 2024,
    name: 'Amol Khatal-Patil',
    party: 'SHS',
    partyName: 'Shiv Sena',
    notes: null,
  },
  {
    office: 'MLA',
    year: 2019,
    name: 'Balasaheb Thorat',
    party: 'INC',
    partyName: 'Indian National Congress',
    notes: null,
  },
]

export const segments: Segment[] = [
  {
    pc: 'Shirdi',
    acNumber: 217,
    name: 'Sangamner',
    reservation: null,
    mla: 'Amol Khatal',
    party: 'SHS',
    partyName: 'Shiv Sena',
  },
]

/** Cache entries for every election query, for `renderPage({ data })` */
export const electionData: [readonly unknown[], unknown][] = [
  [constituencyKeys.profile, profile],
  [constituencyKeys.elections('AC'), assemblyElections],
  [constituencyKeys.elections('PC'), lokSabhaElections],
  [constituencyKeys.election(1), assembly2024],
  [constituencyKeys.representatives('MLA'), mlas],
  [constituencyKeys.segments, segments],
]

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export const summary: DashboardSummary = {
  totalComplaints: 42,
  openComplaints: 17,
  overdueComplaints: 4,
  newToday: 3,
  resolvedThisWeek: 6,
  resolvedComplaints: 25,
  receivedLast7Days: 11,
  unseenAlerts: 2,
  openAlerts: 5,
  today: '2026-12-17',
  weekStart: '2026-12-14',
  areaName: null,
}

const hoursFromNow = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString()

export const needsItem = (over: Partial<NeedsActionItem>): NeedsActionItem => ({
  ticketNo: 'CMP-0001',
  placeName: 'Ashvi Kd',
  placeNameMr: 'आश्वी खुर्द',
  wardName: 'Ashvi Kd',
  category: 'CAT-WATER',
  categoryName: 'Drinking water / tanker',
  categoryNameMr: 'पिण्याचे पाणी / टँकर',
  priority: 'CRITICAL',
  priorityName: 'Critical',
  priorityLevel: 1,
  dueAt: hoursFromNow(5),
  isOverdue: false,
  status: 'NEW',
  statusName: 'New',
  assignedTo: null,
  ...over,
})

export const needsAction: NeedsAction = {
  total: 7,
  items: [
    needsItem({
      ticketNo: 'CMP-0010',
      dueAt: hoursFromNow(20),
      priority: 'HIGH',
      priorityName: 'High',
    }),
    needsItem({ ticketNo: 'CMP-0003', dueAt: hoursFromNow(-50), isOverdue: true }),
    needsItem({ ticketNo: 'CMP-0011', dueAt: hoursFromNow(2), assignedTo: 'Ravi Shinde' }),
    needsItem({ ticketNo: 'CMP-0004', dueAt: hoursFromNow(-5), isOverdue: true }),
    needsItem({ ticketNo: 'CMP-0012', dueAt: hoursFromNow(30) }),
    needsItem({ ticketNo: 'CMP-0013', dueAt: hoursFromNow(40) }),
    needsItem({ ticketNo: 'CMP-0014', dueAt: hoursFromNow(45) }),
  ],
}

export const alert = (over: Partial<Alert>): Alert => ({
  id: 1,
  rule: 'SLA_BREACH',
  ruleName: 'Open complaint past its SLA due date',
  severity: 'warning',
  title: 'SLA breach: CMP-0003 – Drinking water / tanker',
  detail: 'Due 15 Dec, still open',
  raisedAt: hoursFromNow(-2),
  metricValue: null,
  baselineValue: null,
  ticketNo: 'CMP-0003',
  geo: 'VIL-ASHVI-KD',
  placeName: 'Ashvi Kd',
  placeNameMr: null,
  category: 'CAT-WATER',
  categoryName: 'Drinking water / tanker',
  seenAt: null,
  seenBy: null,
  seenByName: null,
  resolvedAt: null,
  status: 'unseen',
  ...over,
})

export const alertsPanel: Paginated<Alert> = {
  items: [
    alert({}),
    alert({
      id: 2,
      rule: 'RISING_WARD_7D',
      severity: 'critical',
      title: 'Rising complaints: Drinking water / tanker – Jorvee',
      ticketNo: null,
      geo: 'VIL-JORVEE',
    }),
  ],
  page: 0,
  pageSize: 3,
  total: 2,
}

/** Cache entries for a dashboard with data */
export const dashboardData: [readonly unknown[], unknown][] = [
  ...electionData,
  [dashboardKeys.summary, summary],
  [dashboardKeys.needsAction, needsAction],
  [alertKeys.list({ status: 'unseen', pageSize: 3 }), alertsPanel],
]
