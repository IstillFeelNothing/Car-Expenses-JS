import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { validateSync } from 'class-validator';
import { DataSource, EntityManager } from 'typeorm';
import { Car } from '../cars/entities/car.entity';
import { Expense } from '../expenses/entities/expense.entity';
import { generateSeedExpenses, SEED_CARS } from './seed-data';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(private readonly dataSource: DataSource) {}

  /** Автоматичний сід при старті, якщо таблиця car порожня. */
  async onApplicationBootstrap(): Promise<void> {
    if (process.env.AUTO_SEED === 'off') {
      return;
    }
    const carsCount = await this.dataSource.getRepository(Car).count();
    if (carsCount === 0) {
      await this.reseed();
    }
  }

  /** Повністю очищає таблиці й заповнює їх заново. */
  async reseed(): Promise<{ cars: number; expenses: number }> {
    const result = await this.dataSource.transaction(async (manager) => {
      await this.clear(manager);
      return this.fill(manager);
    });
    this.logger.log(
      `Базу заповнено: машин — ${result.cars}, витрат — ${result.expenses}`,
    );
    return result;
  }

  private async clear(manager: EntityManager): Promise<void> {
    await manager.createQueryBuilder().delete().from(Expense).execute();
    await manager.createQueryBuilder().delete().from(Car).execute();
    // Скидаємо автоінкремент, щоб id після сіду були однаковими.
    const hasSequence = await manager.query(
      `SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'sqlite_sequence'`,
    );
    if (hasSequence.length > 0) {
      await manager.query(
        `DELETE FROM sqlite_sequence WHERE name IN ('car', 'expense')`,
      );
    }
  }

  private async fill(
    manager: EntityManager,
  ): Promise<{ cars: number; expenses: number }> {
    const cars = SEED_CARS.map((data) => manager.create(Car, data));
    cars.forEach((car) => this.assertValid(car));
    await manager.save(cars);

    const carsBySlug = new Map(cars.map((car) => [car.slug, car]));
    const expenses = generateSeedExpenses().map(({ carSlug, ...data }) => {
      const car = carsBySlug.get(carSlug);
      if (!car) {
        throw new Error(`Невідома машина в сіді: ${carSlug}`);
      }
      return manager.create(Expense, { ...data, car });
    });
    expenses.forEach((expense) => this.assertValid(expense));
    await manager.save(expenses, { chunk: 50 });

    return { cars: cars.length, expenses: expenses.length };
  }

  private assertValid(entity: Car | Expense): void {
    const errors = validateSync(entity);
    if (errors.length > 0) {
      const messages = errors.flatMap((e) =>
        Object.values(e.constraints ?? {}),
      );
      throw new Error(`Невалідні дані сіду: ${messages.join('; ')}`);
    }
  }
}
