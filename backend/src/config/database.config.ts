import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const DEFAULT_DATABASE_PATH = 'data/app.db';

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
  };
}
