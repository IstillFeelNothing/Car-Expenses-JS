/**
 * Суми рахуються в копійках (цілими числами), щоб уникнути похибок float.
 * SQL-вираз для суми в копійках: SUM(CAST(ROUND(amount * 100) AS INTEGER)).
 */
export function sumCentsSql(column: string): string {
  return `COALESCE(SUM(CAST(ROUND(${column} * 100) AS INTEGER)), 0)`;
}

/** Перетворює копійки (рядок або число з SQLite) у гривні з двома знаками. */
export function centsToAmount(
  cents: string | number | null | undefined,
): number {
  return Number(cents ?? 0) / 100;
}
