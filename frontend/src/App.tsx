import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ApiError,
  getCars,
  getCategories,
  getCountries,
  getExpenses,
  getStats,
  type Car,
  type ExpenseFilters,
  type ExpenseList,
  type ExpenseQuery,
  type ExpenseStats,
  type SortField,
} from './api'
import { CategoryStats } from './components/CategoryStats'
import { ExpensesTable } from './components/ExpensesTable'
import { Filters } from './components/Filters'
import { Pagination } from './components/Pagination'
import { StatusMessage } from './components/StatusMessage'
import { Summary } from './components/Summary'
import { EMPTY_FILTERS, readQueryFromUrl, writeQueryToUrl } from './urlState'

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : 'Сталася неочікувана помилка. Спробуйте ще раз.'
}

type LoadState =
  { status: 'loading' } | { status: 'success' } | { status: 'error'; message: string }

function App() {
  // Початковий стан береться з URL, тож фільтри переживають перезавантаження.
  const [query, setQuery] = useState<ExpenseQuery>(() =>
    readQueryFromUrl(window.location.search),
  )
  const [data, setData] = useState<ExpenseList | null>(null)
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [dictionaryError, setDictionaryError] = useState<string | null>(null)
  const [stats, setStats] = useState<ExpenseStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState<string | null>(null)

  // Статистика залежить лише від фільтрів: сортування й сторінка її не змінюють,
  // тому об'єкт фільтрів перестворюється тільки при зміні самих фільтрів.
  const { car, country, category, dateFrom, dateTo, minAmount, maxAmount, search } = query
  const filters = useMemo<ExpenseFilters>(
    () => ({ car, country, category, dateFrom, dateTo, minAmount, maxAmount, search }),
    [car, country, category, dateFrom, dateTo, minAmount, maxAmount, search],
  )
  const [cars, setCars] = useState<Car[]>([])
  const [countries, setCountries] = useState<string[]>([])
  const [categories, setCategories] = useState<string[]>([])

  // Довідники для випадних списків завантажуються один раз.
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const report = (error: unknown) => {
      if (!isAbortError(error)) setDictionaryError(errorMessage(error))
    }
    getCars(signal).then(setCars).catch(report)
    getCountries(signal).then(setCountries).catch(report)
    getCategories(signal).then(setCategories).catch(report)
    return () => controller.abort()
  }, [])

  // Стан фільтрів дзеркалиться в адресний рядок.
  useEffect(() => {
    writeQueryToUrl(query)
  }, [query])

  // Кожна зміна параметрів — новий запит; попередній, якщо ще не завершився,
  // скасовується, щоб застаріла відповідь не перезаписала свіжу.
  useEffect(() => {
    const controller = new AbortController()
    setLoadState({ status: 'loading' })
    getExpenses(query, controller.signal)
      .then((result) => {
        setData(result)
        setLoadState({ status: 'success' })
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return
        setData(null)
        setLoadState({ status: 'error', message: errorMessage(error) })
      })
    return () => controller.abort()
  }, [query, reloadKey])

  useEffect(() => {
    const controller = new AbortController()
    setStatsLoading(true)
    getStats(filters, controller.signal)
      .then((result) => {
        setStats(result)
        setStatsError(null)
        setStatsLoading(false)
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return
        setStats(null)
        setStatsError(errorMessage(error))
        setStatsLoading(false)
      })
    return () => controller.abort()
  }, [filters, reloadKey])

  /** Будь-яка зміна фільтра повертає на першу сторінку. */
  const changeFilters = useCallback((patch: Partial<ExpenseFilters>) => {
    setQuery((prev) => ({ ...prev, ...patch, page: 1 }))
  }, [])

  /**
   * Клік по тій самій колонці змінює напрям, по іншій — сортує за нею
   * (дата й сума спершу за спаданням, категорія — за алфавітом).
   */
  const changeSort = useCallback((field: SortField) => {
    setQuery((prev) => ({
      ...prev,
      sort: field,
      order:
        prev.sort === field
          ? prev.order === 'asc'
            ? 'desc'
            : 'asc'
          : field === 'category'
            ? 'asc'
            : 'desc',
      page: 1,
    }))
  }, [])

  const changePage = useCallback((page: number) => {
    setQuery((prev) => ({ ...prev, page }))
  }, [])

  const resetFilters = useCallback(() => {
    setQuery((prev) => ({ ...prev, ...EMPTY_FILTERS, page: 1 }))
  }, [])

  return (
    <main className="container">
      <h1>Витрати на автомобілі</h1>
      <Filters
        value={query}
        cars={cars}
        countries={countries}
        categories={categories}
        onChange={changeFilters}
        onReset={resetFilters}
      />
      {dictionaryError && (
        <StatusMessage kind="error">
          Не вдалося завантажити списки для фільтрів: {dictionaryError}
        </StatusMessage>
      )}

      <div className="layout">
        <div className="layout-main">
          {loadState.status === 'error' && (
            <StatusMessage
              kind="error"
              action={
                <button
                  type="button"
                  className="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                >
                  Спробувати ще раз
                </button>
              }
            >
              {loadState.message}
            </StatusMessage>
          )}

          {loadState.status === 'loading' && !data && (
            <StatusMessage kind="loading">Завантаження…</StatusMessage>
          )}

          {data && (
            <div
              className={`results${loadState.status === 'loading' ? ' is-loading' : ''}`}
            >
              <Summary total={data.total} totalAmount={data.totalAmount} />

              {loadState.status === 'loading' && (
                <StatusMessage kind="loading">Завантаження…</StatusMessage>
              )}

              {data.total === 0 ? (
                <StatusMessage kind="empty">
                  Нічого не знайдено за цими фільтрами
                </StatusMessage>
              ) : data.items.length === 0 ? (
                <StatusMessage
                  kind="empty"
                  action={
                    <button
                      type="button"
                      className="button"
                      onClick={() => changePage(1)}
                    >
                      На першу сторінку
                    </button>
                  }
                >
                  На цій сторінці записів немає
                </StatusMessage>
              ) : (
                <ExpensesTable
                  items={data.items}
                  sort={query.sort}
                  order={query.order}
                  onSort={changeSort}
                />
              )}

              {data.total > 0 && (
                <Pagination
                  page={query.page}
                  totalPages={Math.ceil(data.total / query.limit)}
                  disabled={loadState.status === 'loading'}
                  onPageChange={changePage}
                />
              )}
            </div>
          )}
        </div>
        <aside className="layout-side">
          <CategoryStats
            rows={stats?.byCategory ?? []}
            loading={statsLoading}
            error={statsError}
          />
        </aside>
      </div>
    </main>
  )
}

export default App
