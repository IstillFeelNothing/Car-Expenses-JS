import { TransformFnParams } from 'class-transformer';

/** Обрізає пробіли; порожній рядок вважається відсутнім параметром. */
export function trimToUndefined({ value }: TransformFnParams): unknown {
  if (typeof value !== 'string') {
    return value;
  }
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}
