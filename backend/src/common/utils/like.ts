/**
 * Символ екранування для LIKE. Зворотна коса риска не підходить:
 * QueryBuilder TypeORM вирізає її з тексту запиту.
 */
const ESCAPE_CHAR = '!';

/**
 * Шаблон LIKE «містить» для пошуку без урахування регістру.
 * Спецсимволи %, _ і сам символ екранування екрануються, щоб пошук
 * ішов за буквальним текстом. Використовувати з ULOWER(колонка) і LIKE_ESCAPE.
 */
export function likeContains(value: string): string {
  const escaped = value
    .toLocaleLowerCase('uk-UA')
    .replace(/[!%_]/g, (ch) => `${ESCAPE_CHAR}${ch}`);
  return `%${escaped}%`;
}

export const LIKE_ESCAPE = `ESCAPE '${ESCAPE_CHAR}'`;
