import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient, type Paginated } from './apiClient'

// ---------------------------------------------------------------------------
// Types — shaped like Politex-Backend app/api/routes/expenses.py
// ---------------------------------------------------------------------------

/** SPENT: money paid out. HANDED_OVER: cash given to a person to spend for it. */
export type ExpenseKind = 'SPENT' | 'HANDED_OVER'

export interface ExpenseMeta {
  events: { value: number; label: string; date: string }[]
  /** Election names used so far, latest first */
  elections: string[]
}

export interface Expense {
  id: number
  kind: ExpenseKind
  eventId: number | null
  eventTitle: string | null
  eventDate: string | null
  election: string | null
  amount: number
  /** YYYY-MM-DD */
  date: string
  person: string | null
  note: string | null
  enteredBy: string | null
  enteredAt: string
}

export interface ExpenseInput {
  kind: ExpenseKind
  eventId: number | null
  election: string | null
  amount: number
  date: string
  person: string | null
  note: string | null
}

export interface ExpenseFilters {
  search?: string
  kind?: ExpenseKind
  event?: number
  election?: string
}

export interface ExpenseParams extends ExpenseFilters {
  page: number
  pageSize: number
}

interface Totals {
  spent: number
  handedOver: number
  total: number
  entries: number
}

export interface ExpenseSummary extends Totals {
  byEvent: (Totals & { id: number; name: string; date: string })[]
  byElection: (Totals & { name: string; date: string })[]
}

const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))

export const expensesService = {
  meta: () => apiClient.get<ExpenseMeta>('/expenses/meta'),
  summary: (filters: ExpenseFilters) =>
    apiClient.get<ExpenseSummary>('/expenses/summary', clean(filters)),
  list: (params: ExpenseParams) => apiClient.get<Paginated<Expense>>('/expenses', clean(params)),
  create: (body: ExpenseInput) => apiClient.post<{ id: number }>('/expenses', body),
  update: (id: number, body: ExpenseInput) =>
    apiClient.put<{ id: number }>(`/expenses/${id}`, body),
  remove: (id: number) => apiClient.delete<void>(`/expenses/${id}`),
}

export const expenseKeys = {
  all: ['expenses'] as const,
  meta: ['expenses', 'meta'] as const,
  summary: (filters: ExpenseFilters) => ['expenses', 'summary', filters] as const,
  list: (params: ExpenseParams) => ['expenses', 'list', params] as const,
}

export const useExpenseMeta = (enabled = true) =>
  useQuery({ queryKey: expenseKeys.meta, queryFn: expensesService.meta, enabled })

export const useExpenseSummary = (filters: ExpenseFilters, enabled = true) =>
  useQuery({
    queryKey: expenseKeys.summary(filters),
    queryFn: () => expensesService.summary(filters),
    placeholderData: keepPreviousData,
    enabled,
  })

export const useExpenses = (params: ExpenseParams, enabled = true) =>
  useQuery({
    queryKey: expenseKeys.list(params),
    queryFn: () => expensesService.list(params),
    placeholderData: keepPreviousData,
    enabled,
  })

/** A change refreshes the list, the totals and the election names */
export function useExpenseMutations() {
  const client = useQueryClient()
  const refresh = () => client.invalidateQueries({ queryKey: expenseKeys.all })
  return {
    save: useMutation({
      mutationFn: ({ id, body }: { id?: number; body: ExpenseInput }) =>
        id ? expensesService.update(id, body) : expensesService.create(body),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: expensesService.remove, onSuccess: refresh }),
  }
}

/** ₹ in Indian grouping: 2450000 → ₹24,50,000 */
export const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})
