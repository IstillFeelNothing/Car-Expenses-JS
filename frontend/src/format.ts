const moneyFormatter = new Intl.NumberFormat('uk-UA', {
  style: 'currency',
  currency: 'UAH',
})

/** 1250.5 → «1 250,50 грн» */
export function formatMoney(amount: number): string {
  return moneyFormatter.format(amount)
}

/** "2026-11-03" → "03.11.2026" (без Date, щоб не зсувати дату часовим поясом). */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-')
  return `${day}.${month}.${year}`
}

const countFormatter = new Intl.NumberFormat('uk-UA')

export function formatCount(value: number): string {
  return countFormatter.format(value)
}
