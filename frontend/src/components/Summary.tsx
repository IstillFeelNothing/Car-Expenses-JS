import { formatCount, formatMoney } from '../format'

interface SummaryProps {
  total: number
  totalAmount: number
}

export function Summary({ total, totalAmount }: SummaryProps) {
  return (
    <section className="summary" aria-label="Підсумок за фільтрами">
      <div className="summary-card">
        <span className="summary-label">Записів</span>
        <strong className="summary-value">{formatCount(total)}</strong>
      </div>
      <div className="summary-card">
        <span className="summary-label">Загальна сума</span>
        <strong className="summary-value">{formatMoney(totalAmount)}</strong>
      </div>
    </section>
  )
}
