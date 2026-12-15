import type { Expense } from '../api'
import { formatDate, formatMoney } from '../format'

interface ExpensesTableProps {
  items: Expense[]
}

export function ExpensesTable({ items }: ExpensesTableProps) {
  return (
    <div className="table-wrap">
      <table className="expenses-table">
        <thead>
          <tr>
            <th scope="col">Дата</th>
            <th scope="col">Машина</th>
            <th scope="col">Категорія</th>
            <th scope="col" className="num">
              Сума
            </th>
            <th scope="col">Опис</th>
          </tr>
        </thead>
        <tbody>
          {items.map((expense) => (
            <tr key={expense.id}>
              <td className="nowrap">{formatDate(expense.date)}</td>
              <td>{expense.car.name}</td>
              <td>{expense.category}</td>
              <td className="num nowrap">{formatMoney(expense.amount)}</td>
              <td className="muted">{expense.description ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
