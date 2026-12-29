/** Labels of the newer screens, kept per screen and merged into the main dictionaries (en.ts, mr.ts, hi.ts) */
import { chatEn, chatHi, chatMr } from './chat'
import { expensesEn, expensesHi, expensesMr, sharedEn, sharedHi, sharedMr } from './expenses'
import { localBodiesEn, localBodiesHi, localBodiesMr } from './local-bodies'
import { reportsEn, reportsHi, reportsMr } from './reports'
import { schemeEn, schemeHi, schemeMr } from './scheme'

export const modulesEn = {
  ...sharedEn,
  ...chatEn,
  ...reportsEn,
  ...expensesEn,
  ...schemeEn,
  ...localBodiesEn,
} as const
export const modulesMr = {
  ...sharedMr,
  ...chatMr,
  ...reportsMr,
  ...expensesMr,
  ...schemeMr,
  ...localBodiesMr,
}
export const modulesHi = {
  ...sharedHi,
  ...chatHi,
  ...reportsHi,
  ...expensesHi,
  ...schemeHi,
  ...localBodiesHi,
}
