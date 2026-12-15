import type { CategoryStats as CategoryStatsRow } from '../api'
import { formatCount, formatMoney } from '../format'

interface CategoryStatsProps {
  rows: CategoryStatsRow[]
  loading: boolean
  error: string | null
}

/** Горизонтальні смужки на CSS: довжина пропорційна сумі категорії. */
export function CategoryStats({ rows, loading, error }: CategoryStatsProps) {
  const max = Math.max(...rows.map((row) => row.total), 0)

  return (
    <section
      className={`stats${loading ? ' is-loading' : ''}`}
      aria-labelledby="stats-title"
    >
      <h2 id="stats-title">Статистика за категоріями</h2>

      {error ? (
        <p className="stats-note status-error-text">{error}</p>
      ) : rows.length === 0 ? (
        <p className="stats-note">{loading ? 'Завантаження…' : 'Немає даних'}</p>
      ) : (
        <ul className="stats-list">
          {rows.map((row) => (
            <li key={row.category} className="stats-row">
              <div className="stats-head">
                <span className="stats-name">{row.category}</span>
                <span className="stats-total">{formatMoney(row.total)}</span>
              </div>
              <div className="stats-bar" aria-hidden="true">
                <div
                  className="stats-bar-fill"
                  style={{ width: `${max > 0 ? (row.total / max) * 100 : 0}%` }}
                />
              </div>
              <span className="stats-count">
                {formatCount(row.count)} {pluralRecords(row.count)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** 1 запис, 2 записи, 5 записів. */
function pluralRecords(count: number): string {
  const rule = new Intl.PluralRules('uk-UA').select(count)
  if (rule === 'one') return 'запис'
  if (rule === 'few') return 'записи'
  return 'записів'
}
