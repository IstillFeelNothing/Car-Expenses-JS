import { useCallback, useEffect, useState } from 'react'
import {
  getCars,
  getCategories,
  getCountries,
  getExpenses,
  type Car,
  type ExpenseFilters,
  type ExpenseList,
  type ExpenseQuery,
  type SortField,
} from './api'
import { ExpensesTable } from './components/ExpensesTable'
import { Filters } from './components/Filters'
import { Pagination } from './components/Pagination'
import { Summary } from './components/Summary'
import { EMPTY_FILTERS, readQueryFromUrl, writeQueryToUrl } from './urlState'

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

function App() {
  // Початковий стан береться з URL, тож фільтри переживають перезавантаження.
  const [query, setQuery] = useState<ExpenseQuery>(() =>
    readQueryFromUrl(window.location.search),
  )
  const [data, setData] = useState<ExpenseList | null>(null)
  const [cars, setCars] = useState<Car[]>([])
  const [countries, setCountries] = useState<string[]>([])
  const [categories, setCategories] = useState<string[]>([])

  // Довідники для випадних списків завантажуються один раз.
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const report = (error: unknown) => {
      if (!isAbortError(error)) console.error(error)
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
    getExpenses(query, controller.signal)
      .then(setData)
      .catch((error: unknown) => {
        if (!isAbortError(error)) console.error(error)
      })
    return () => controller.abort()
  }, [query])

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
      {data && (
        <>
          <Summary total={data.total} totalAmount={data.totalAmount} />
          <ExpensesTable
            items={data.items}
            sort={query.sort}
            order={query.order}
            onSort={changeSort}
          />
          <Pagination
            page={query.page}
            totalPages={Math.ceil(data.total / query.limit)}
            onPageChange={changePage}
          />
        </>
      )}
    </main>
  )
}

export default App
