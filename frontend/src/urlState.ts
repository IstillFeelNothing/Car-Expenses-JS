import {
  FILTER_KEYS,
  type ExpenseFilters,
  type ExpenseQuery,
  type SortField,
  type SortOrder,
} from './api'

export const EMPTY_FILTERS: ExpenseFilters = {
  car: '',
  country: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minAmount: '',
  maxAmount: '',
  search: '',
}

export const DEFAULT_QUERY: ExpenseQuery = {
  ...EMPTY_FILTERS,
  sort: 'date',
  order: 'desc',
  page: 1,
  limit: 20,
}

const SORT_FIELDS: readonly SortField[] = ['date', 'amount', 'category']
const SORT_ORDERS: readonly SortOrder[] = ['asc', 'desc']

function isSortField(value: string | null): value is SortField {
  return value !== null && (SORT_FIELDS as readonly string[]).includes(value)
}

function isSortOrder(value: string | null): value is SortOrder {
  return value !== null && (SORT_ORDERS as readonly string[]).includes(value)
}

function positiveInt(value: string | null, fallback: number, max = Infinity): number {
  const number = Number(value)
  return Number.isInteger(number) && number >= 1 && number <= max ? number : fallback
}

/**
 * Читає стан сторінки з query-рядка URL. Невідомі значення sort/order
 * і некоректні page/limit замінюються типовими; решту перевіряє бекенд.
 */
export function readQueryFromUrl(search: string): ExpenseQuery {
  const params = new URLSearchParams(search)
  const filters = { ...EMPTY_FILTERS }
  for (const key of FILTER_KEYS) {
    filters[key] = params.get(key) ?? ''
  }
  const sort = params.get('sort')
  const order = params.get('order')

  return {
    ...filters,
    sort: isSortField(sort) ? sort : DEFAULT_QUERY.sort,
    order: isSortOrder(order) ? order : DEFAULT_QUERY.order,
    page: positiveInt(params.get('page'), DEFAULT_QUERY.page),
    limit: positiveInt(params.get('limit'), DEFAULT_QUERY.limit, 100),
  }
}

/** Query-рядок без порожніх фільтрів і без типових sort/order/page/limit. */
export function queryToUrlSearch(query: ExpenseQuery): string {
  const params = new URLSearchParams()
  for (const key of FILTER_KEYS) {
    const value = query[key].trim()
    if (value !== '') params.set(key, value)
  }
  if (query.sort !== DEFAULT_QUERY.sort) params.set('sort', query.sort)
  if (query.order !== DEFAULT_QUERY.order) params.set('order', query.order)
  if (query.page !== DEFAULT_QUERY.page) params.set('page', String(query.page))
  if (query.limit !== DEFAULT_QUERY.limit) params.set('limit', String(query.limit))
  return params.toString()
}

/** Оновлює адресу без перезавантаження й без нового запису в історії. */
export function writeQueryToUrl(query: ExpenseQuery): void {
  const search = queryToUrlSearch(query)
  const url = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
  window.history.replaceState(null, '', url)
}
