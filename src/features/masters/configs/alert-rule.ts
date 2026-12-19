import { z } from 'zod'
import { defineMaster } from '../types'
import { columns, fieldSchemas } from './shared'

const severities = [
  { value: 'critical', label: 'Critical' },
  { value: 'warning', label: 'Warning' },
  { value: 'info', label: 'Info' },
]

/**
 * The thresholds behind the hourly alerts, tuned with the office. The rule types are fixed (the alert job
 * runs exactly these), so rules are edited, not added. A number a rule type does not use is ignored.
 */
export const alertRule = defineMaster({
  key: 'alertRule',
  title: 'Alert rules',
  description:
    'When an alert is raised: % rise in a ward and category, minimum complaints, SLA breach, days without an update. Checked every hour.',
  // Edit only: the alert job knows these rule types, new ones cannot be added here
  singleton: true,
  defaultSort: 'code',
  columns: [
    { key: 'name', header: 'Rule', card: 'title' },
    columns.code,
    { key: 'ruleType', header: 'Type', type: 'code' },
    { key: 'thresholdPct', header: '% rise', type: 'number' },
    { key: 'windowDays', header: 'Days compared', type: 'number' },
    { key: 'minCount', header: 'Min. complaints', type: 'number' },
    { key: 'staleDays', header: 'Days without update', type: 'number' },
    {
      key: 'severity',
      header: 'Severity',
      filter: { options: severities },
    },
    columns.status,
  ],
  fields: [
    { name: 'name', label: 'Rule', type: 'text', required: true, wide: true },
    { name: 'ruleType', label: 'Type', type: 'text', readOnlyOnEdit: true },
    { name: 'severity', label: 'Severity', type: 'select', options: severities, required: true },
    {
      name: 'thresholdPct',
      label: '% rise that raises an alert',
      type: 'number',
      help: 'Rising rules only. 50 = this period has 50% more complaints than the one before.',
    },
    {
      name: 'windowDays',
      label: 'Days compared',
      type: 'number',
      help: 'Rising rules only. 7 = last 7 days against the 7 days before.',
    },
    {
      name: 'minCount',
      label: 'Minimum complaints',
      type: 'number',
      help: 'Rising rules only. Fewer complaints than this in the period never raise an alert.',
    },
    {
      name: 'staleDays',
      label: 'Days without an update',
      type: 'number',
      help: 'No-follow-up rule only.',
    },
    { name: 'active', label: 'Active', type: 'switch' },
  ],
  schema: z.object({
    name: fieldSchemas.text('Rule', 120),
    severity: z.enum(['critical', 'warning', 'info'], { error: 'Choose a severity' }),
    thresholdPct: fieldSchemas.optionalNumber('% rise', 1, 1000),
    windowDays: fieldSchemas.optionalNumber('Days compared', 1, 90),
    minCount: fieldSchemas.optionalNumber('Minimum complaints', 1, 1000),
    staleDays: fieldSchemas.optionalNumber('Days without an update', 1, 90),
    active: fieldSchemas.active,
  }),
})
