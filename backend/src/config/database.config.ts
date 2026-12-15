import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const DEFAULT_DATABASE_PATH = 'data/app.db';

/** Мінімальний інтерфейс з'єднання better-sqlite3, потрібний для реєстрації функцій. */
interface SqliteFunctionRegistry {
  function(
    name: string,
    options: { deterministic: boolean },
    fn: (value: unknown) => unknown,
  ): unknown;
}

/**
 * Вбудований LOWER() у SQLite змінює регістр лише латиниці, тому для
 * пошуку без урахування регістру кирилиці реєструємо ULOWER() на базі JS.
 */
function registerSqlFunctions(db: SqliteFunctionRegistry): void {
  db.function('ULOWER', { deterministic: true }, (value) =>
    typeof value === 'string' ? value.toLocaleLowerCase('uk-UA') : value,
  );
}

/**
 * Налаштування TypeORM для SQLite. Шлях до файлу БД можна перевизначити
 * через DATABASE_PATH (наприклад, ":memory:" для e2e-тестів).
 */
export function databaseConfig(): TypeOrmModuleOptions {
  const database = process.env.DATABASE_PATH ?? DEFAULT_DATABASE_PATH;

  if (database !== ':memory:') {
    mkdirSync(dirname(database), { recursive: true });
  }

  return {
    type: 'better-sqlite3',
    database,
    autoLoadEntities: true,
    synchronize: true,
    prepareDatabase: registerSqlFunctions,
    // DB_LOGGING=true виводить у консоль SQL-запити (зручно перевіряти фільтри).
    logging: process.env.DB_LOGGING === 'true' ? ['query'] : false,
  };
}
