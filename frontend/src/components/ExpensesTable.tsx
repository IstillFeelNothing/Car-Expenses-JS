import type { Expense, SortField, SortOrder } from '../api'
import { formatDate, formatMoney } from '../format'

interface ExpensesTableProps {
  items: Expense[]
  sort: SortField
  order: SortOrder
  onSort: (field: SortField) => void
}

interface SortableHeaderProps {
  field: SortField
  label: string
  sort: SortField
  order: SortOrder
  onSort: (field: SortField) => void
  className?: string
}

function SortableHeader({
  field,
  label,
  sort,
  order,
  onSort,
  className,
}: SortableHeaderProps) {
  const active = sort === field
  const ariaSort = active ? (order === 'asc' ? 'ascending' : 'descending') : 'none'
  const arrow = active ? (order === 'asc' ? '▲' : '▼') : '↕'

  return (
    <th scope="col" aria-sort={ariaSort} className={className}>
      <button
        type="button"
        className={`sort-button${active ? ' active' : ''}`}
        onClick={() => onSort(field)}
        title="Змінити сортування"
      >
        {label}
        <span className="sort-arrow" aria-hidden="true">
          {arrow}
        </span>
      </button>
    </th>
  )
}

export function ExpensesTable({ items, sort, order, onSort }: ExpensesTableProps) {
  const headerProps = { sort, order, onSort }

  return (
    <div className="table-wrap">
      <table className="expenses-table">
        <thead>
          <tr>
            <SortableHeader field="date" label="Дата" {...headerProps} />
            <th scope="col">Машина</th>
            <SortableHeader field="category" label="Категорія" {...headerProps} />
            <SortableHeader
              field="amount"
              label="Сума"
              className="num"
              {...headerProps}
            />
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
