import { useEffect, useState } from 'react'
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

const EMPTY_FILTERS: ExpenseFilters = {
  car: '',
  country: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minAmount: '',
  maxAmount: '',
  search: '',
}

const INITIAL_QUERY: ExpenseQuery = {
  ...EMPTY_FILTERS,
  sort: 'date',
  order: 'desc',
  page: 1,
  limit: 20,
}

function App() {
  const [query, setQuery] = useState<ExpenseQuery>(INITIAL_QUERY)
  const [data, setData] = useState<ExpenseList | null>(null)
  const [cars, setCars] = useState<Car[]>([])
  const [countries, setCountries] = useState<string[]>([])
  const [categories, setCategories] = useState<string[]>([])

  // Довідники для випадних списків завантажуються один раз.
  useEffect(() => {
    getCars().then(setCars).catch(console.error)
    getCountries().then(setCountries).catch(console.error)
    getCategories().then(setCategories).catch(console.error)
  }, [])

  // Кожна зміна параметрів — новий запит до бекенду.
  useEffect(() => {
    getExpenses(query).then(setData).catch(console.error)
  }, [query])

  /** Будь-яка зміна фільтра повертає на першу сторінку. */
  const changeFilters = (patch: Partial<ExpenseFilters>) => {
    setQuery((prev) => ({ ...prev, ...patch, page: 1 }))
  }

  /**
   * Клік по тій самій колонці змінює напрям, по іншій — сортує за нею
   * (дата й сума спершу за спаданням, категорія — за алфавітом).
   */
  const changeSort = (field: SortField) => {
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
  }

  const changePage = (page: number) => {
    setQuery((prev) => ({ ...prev, page }))
  }

  const resetFilters = () => {
    setQuery((prev) => ({ ...prev, ...EMPTY_FILTERS, page: 1 }))
  }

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
