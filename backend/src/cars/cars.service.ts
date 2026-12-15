import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LIKE_ESCAPE, likeContains } from '../common/utils/like';
import { centsToAmount, sumCentsSql } from '../common/utils/money';
import { ExpenseResponseDto } from '../expenses/dto/expense-response.dto';
import { Expense } from '../expenses/entities/expense.entity';
import { CarFilterDto } from './dto/car-filter.dto';
import { CarResponseDto } from './dto/car-response.dto';
import { Car, isValidCarSlug } from './entities/car.entity';

interface CarRow {
  id: number;
  slug: string;
  name: string;
  country: string;
  expensesCount: number | string;
  expensesTotalCents: number | string;
}

@Injectable()
export class CarsService {
  constructor(
    @InjectRepository(Car) private readonly cars: Repository<Car>,
    @InjectRepository(Expense) private readonly expenses: Repository<Expense>,
  ) {}

  /** Машини з кількістю й сумою витрат — один запит з LEFT JOIN + GROUP BY. */
  async findAll(filter: CarFilterDto): Promise<CarResponseDto[]> {
    const qb = this.cars
      .createQueryBuilder('c')
      .leftJoin('c.expenses', 'e')
      .select([
        'c.id AS id',
        'c.slug AS slug',
        'c.name AS name',
        'c.country AS country',
      ])
      .addSelect('COUNT(e.id)', 'expensesCount')
      .addSelect(sumCentsSql('e.amount'), 'expensesTotalCents')
      .groupBy('c.id')
      .orderBy('c.name', 'ASC')
      .addOrderBy('c.id', 'ASC');

    if (filter.country !== undefined) {
      qb.andWhere('c.country = :country', { country: filter.country });
    }
    if (filter.search !== undefined) {
      qb.andWhere(`ULOWER(c.name) LIKE :search ${LIKE_ESCAPE}`, {
        search: likeContains(filter.search),
      });
    }

    const rows = await qb.getRawMany<CarRow>();
    return rows.map((row) => ({
      id: Number(row.id),
      slug: row.slug,
      name: row.name,
      country: row.country,
      expensesCount: Number(row.expensesCount),
      expensesTotal: centsToAmount(row.expensesTotalCents),
    }));
  }

  /** Унікальні країни, відсортовані за алфавітом. */
  async findCountries(): Promise<string[]> {
    const rows = await this.cars
      .createQueryBuilder('c')
      .select('DISTINCT c.country', 'country')
      .orderBy('c.country', 'ASC')
      .getRawMany<{ country: string }>();
    return rows.map((row) => row.country);
  }

  /** Витрати машини за slug, від нових до старих. */
  async findExpensesBySlug(slug: string): Promise<ExpenseResponseDto[]> {
    if (!isValidCarSlug(slug) || !(await this.cars.existsBy({ slug }))) {
      throw new NotFoundException('Машину не знайдено');
    }

    const expenses = await this.expenses
      .createQueryBuilder('e')
      .innerJoinAndSelect('e.car', 'c')
      .where('c.slug = :slug', { slug })
      .orderBy('e.date', 'DESC')
      .addOrderBy('e.id', 'DESC')
      .getMany();

    return expenses.map(ExpenseResponseDto.fromEntity);
  }
}
