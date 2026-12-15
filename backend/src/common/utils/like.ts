/** Екранує спецсимволи LIKE, щоб пошук ішов за буквальним текстом. */
export function likeContains(value: string): string {
  return `%${value.toLowerCase().replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

export const LIKE_ESCAPE = `ESCAPE '\\'`;
