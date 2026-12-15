import { useEffect, useState } from 'react'
import type { Car, ExpenseFilters } from '../api'

/** Затримка перед запитом під час введення пошукового тексту. */
const SEARCH_DEBOUNCE_MS = 400

interface FiltersProps {
  value: ExpenseFilters
  cars: Car[]
  countries: string[]
  categories: string[]
  onChange: (patch: Partial<ExpenseFilters>) => void
  onReset: () => void
}

export function Filters({
  value,
  cars,
  countries,
  categories,
  onChange,
  onReset,
}: FiltersProps) {
  // Текст пошуку живе локально, а у фільтри потрапляє через 400 мс тиші.
  const [searchText, setSearchText] = useState(value.search)

  // Синхронізація ззовні: скидання фільтрів або стан з URL.
  useEffect(() => {
    setSearchText(value.search)
  }, [value.search])

  useEffect(() => {
    if (searchText === value.search) return
    const timer = window.setTimeout(
      () => onChange({ search: searchText }),
      SEARCH_DEBOUNCE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [searchText, value.search, onChange])

  return (
    <form
      className="filters"
      aria-label="Фільтри витрат"
      onSubmit={(event) => event.preventDefault()}
    >
      <label className="field">
        <span>Машина</span>
        <select value={value.car} onChange={(e) => onChange({ car: e.target.value })}>
          <option value="">Усі</option>
          {cars.map((car) => (
            <option key={car.slug} value={car.slug}>
              {car.name}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Країна</span>
        <select
          value={value.country}
          onChange={(e) => onChange({ country: e.target.value })}
        >
          <option value="">Усі</option>
          {countries.map((country) => (
            <option key={country} value={country}>
              {country}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Категорія</span>
        <select
          value={value.category}
          onChange={(e) => onChange({ category: e.target.value })}
        >
          <option value="">Усі</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Дата від</span>
        <input
          type="date"
          value={value.dateFrom}
          onChange={(e) => onChange({ dateFrom: e.target.value })}
        />
      </label>

      <label className="field">
        <span>Дата до</span>
        <input
          type="date"
          value={value.dateTo}
          onChange={(e) => onChange({ dateTo: e.target.value })}
        />
      </label>

      <label className="field">
        <span>Сума від, грн</span>
        <input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          placeholder="0"
          value={value.minAmount}
          onChange={(e) => onChange({ minAmount: e.target.value })}
        />
      </label>

      <label className="field">
        <span>Сума до, грн</span>
        <input
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          placeholder="∞"
          value={value.maxAmount}
          onChange={(e) => onChange({ maxAmount: e.target.value })}
        />
      </label>

      <label className="field field-search">
        <span>Пошук в описі</span>
        <input
          type="search"
          placeholder="Наприклад, бак"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
      </label>

      <div className="field field-actions">
        <button
          type="button"
          className="button"
          onClick={() => {
            // Скасовує і відкладений пошук, якщо таймер debounce ще не спрацював.
            setSearchText('')
            onReset()
          }}
        >
          Скинути фільтри
        </button>
      </div>
    </form>
  )
}
