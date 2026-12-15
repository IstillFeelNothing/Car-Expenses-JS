/** Типізований клієнт до бекенду. Уся фільтрація виконується на сервері. */

export type SortField = 'date' | 'amount' | 'category'
export type SortOrder = 'asc' | 'desc'

/** Значення фільтрів так, як їх вводить користувач (рядки з форми). */
export interface ExpenseFilters {
  car: string
  country: string
  category: string
  dateFrom: string
  dateTo: string
  minAmount: string
  maxAmount: string
  search: string
}

export interface ExpenseQuery extends ExpenseFilters {
  sort: SortField
  order: SortOrder
  page: number
  limit: number
}

export interface Car {
  id: number
  slug: string
  name: string
  country: string
  expensesCount: number
  expensesTotal: number
}

export interface Expense {
  id: number
  amount: number
  category: string
  date: string
  description: string | null
  car: { slug: string; name: string }
}

export interface ExpenseList {
  items: Expense[]
  total: number
  page: number
  limit: number
  totalAmount: number
}

export interface CategoryStats {
  category: string
  count: number
  total: number
}

export interface CarStats {
  slug: string
  name: string
  count: number
  total: number
}

export interface ExpenseStats {
  byCategory: CategoryStats[]
  byCar: CarStats[]
}

interface ErrorBody {
  statusCode: number
  message: string
  error: string
}

/** Помилка API з HTTP-статусом і повідомленням від бекенду. */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type QueryParams = Record<string, string | number | undefined>

/** Будує query-рядок; порожні значення в запит не потрапляють. */
export function toSearchParams(params: QueryParams): URLSearchParams {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue
    const text = String(value).trim()
    if (text !== '') search.set(key, text)
  }
  return search
}

function isErrorBody(value: unknown): value is ErrorBody {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ErrorBody).message === 'string'
  )
}

async function request<T>(
  path: string,
  params: QueryParams = {},
  signal?: AbortSignal,
): Promise<T> {
  const query = toSearchParams(params).toString()
  const url = `/api${path}${query ? `?${query}` : ''}`

  let response: Response
  try {
    response = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(
      0,
      'Не вдалося зʼєднатися із сервером. Перевірте, чи запущено бекенд.',
    )
  }

  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = isErrorBody(body)
      ? body.message
      : `Помилка сервера (${response.status}).`
    throw new ApiError(response.status, message)
  }
  return body as T
}

export const FILTER_KEYS = [
  'car',
  'country',
  'category',
  'dateFrom',
  'dateTo',
  'minAmount',
  'maxAmount',
  'search',
] as const satisfies readonly (keyof ExpenseFilters)[]

/**
 * Лише фільтри, без сортування й пагінації: /api/expenses/stats відхиляє
 * зайві параметри з 400, тому ключі вибираються явно.
 */
function filterParams(filters: ExpenseFilters): QueryParams {
  return Object.fromEntries(FILTER_KEYS.map((key) => [key, filters[key]]))
}

export function getExpenses(
  query: ExpenseQuery,
  signal?: AbortSignal,
): Promise<ExpenseList> {
  const { sort, order, page, limit } = query
  return request<ExpenseList>(
    '/expenses',
    { ...filterParams(query), sort, order, page, limit },
    signal,
  )
}

export function getStats(
  filters: ExpenseFilters,
  signal?: AbortSignal,
): Promise<ExpenseStats> {
  return request<ExpenseStats>('/expenses/stats', filterParams(filters), signal)
}

export function getCars(signal?: AbortSignal): Promise<Car[]> {
  return request<Car[]>('/cars', {}, signal)
}

export function getCategories(signal?: AbortSignal): Promise<string[]> {
  return request<string[]>('/expenses/categories', {}, signal)
}

export function getCountries(signal?: AbortSignal): Promise<string[]> {
  return request<string[]>('/cars/countries', {}, signal)
}
