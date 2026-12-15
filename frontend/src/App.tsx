import { useEffect, useState } from 'react'
import { getExpenses, type ExpenseList, type ExpenseQuery } from './api'
import { ExpensesTable } from './components/ExpensesTable'
import { Summary } from './components/Summary'

const INITIAL_QUERY: ExpenseQuery = {
  car: '',
  country: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minAmount: '',
  maxAmount: '',
  search: '',
  sort: 'date',
  order: 'desc',
  page: 1,
  limit: 20,
}

function App() {
  const [data, setData] = useState<ExpenseList | null>(null)

  useEffect(() => {
    getExpenses(INITIAL_QUERY).then(setData).catch(console.error)
  }, [])

  return (
    <main className="container">
      <h1>Витрати на автомобілі</h1>
      {data && (
        <>
          <Summary total={data.total} totalAmount={data.totalAmount} />
          <ExpensesTable items={data.items} />
        </>
      )}
    </main>
  )
}

export default App
