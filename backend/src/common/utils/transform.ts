import { TransformFnParams } from 'class-transformer';

/** Обрізає пробіли; порожній рядок вважається відсутнім параметром. */
export function trimToUndefined({ value }: TransformFnParams): unknown {
  if (typeof value !== 'string') {
    return value;
  }
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

/**
 * Список через кому: "toyota, honda" → ["toyota", "honda"].
 * Порожні елементи й дублікати відкидаються; порожній список — відсутній параметр.
 * Повторений параметр (?car=a&car=b) теж підтримується.
 */
export function commaSeparatedList({ value }: TransformFnParams): unknown {
  if (value === undefined || value === null) {
    return undefined;
  }
  const parts = (Array.isArray(value) ? value : [value])
    .map(String)
    .flatMap((part) => part.split(','))
    .map((part) => part.trim())
    .filter((part) => part !== '');
  const unique = [...new Set(parts)];
  return unique.length === 0 ? undefined : unique;
}

/**
 * Рядок → число. Порожній рядок — відсутній параметр, нечислове значення
 * лишається NaN, щоб валідатор повернув зрозуміле повідомлення.
 */
export function toNumber({ value }: TransformFnParams): unknown {
  if (typeof value !== 'string') {
    return value;
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    return undefined;
  }
  return /^-?\d+(\.\d+)?$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}
