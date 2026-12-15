import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { LIKE_ESCAPE, likeContains } from '../common/utils/like';
import { centsToAmount, sumCentsSql } from '../common/utils/money';
import {
  BaseExpenseFilterDto,
  DEFAULT_LIMIT,
  DEFAULT_PAGE,
  ExpenseFilterDto,
  ExpenseSortField,
} from './dto/expense-filter.dto';
import { ExpenseListResponseDto } from './dto/expense-list-response.dto';
import { ExpenseResponseDto } from './dto/expense-response.dto';
import {
  CarStatsDto,
  CategoryStatsDto,
  ExpenseStatsResponseDto,
} from './dto/expense-stats-response.dto';
import { Expense } from './entities/expense.entity';

/** Білий список колонок сортування: значення з запиту в SQL не потрапляє. */
const SORT_COLUMNS: Record<ExpenseSortField, string> = {
  date: 'e.date',
  amount: 'e.amount',
  category: 'e.category',
};

interface CategoryStatsRow {
  category: string;
  count: number | string;
  totalCents: number | string;
}

interface CarStatsRow {
  slug: string;
  name: string;
  count: number | string;
  totalCents: number | string;
}

interface TotalsRow {
  total: number | string;
  totalCents: number | string;
}

@Injectable()
export class ExpensesService {
  constructor(
    @InjectRepository(Expense) private readonly expenses: Repository<Expense>,
  ) {}

  async findAll(filter: ExpenseFilterDto): Promise<ExpenseListResponseDto> {
    const page = filter.page ?? DEFAULT_PAGE;
    const limit = filter.limit ?? DEFAULT_LIMIT;
    const sortColumn = SORT_COLUMNS[filter.sort ?? 'date'];
    const order = filter.order === 'asc' ? 'ASC' : 'DESC';

    const itemsQuery = this.filteredQuery(filter)
      .addSelect(['c.slug', 'c.name'])
      .orderBy(sortColumn, order)
      .addOrderBy('e.id', 'DESC')
      .offset((page - 1) * limit)
      .limit(limit);

    // Підсумки рахуються з тими самими фільтрами, але без пагінації.
    const totalsQuery = this.filteredQuery(filter)
      .select('COUNT(e.id)', 'total')
      .addSelect(sumCentsSql('e.amount'), 'totalCents');

    const [items, totals] = await Promise.all([
      itemsQuery.getMany(),
      totalsQuery.getRawOne<TotalsRow>(),
    ]);

    return {
      items: items.map(ExpenseResponseDto.fromEntity),
      total: Number(totals?.total ?? 0),
      page,
      limit,
      totalAmount: centsToAmount(totals?.totalCents),
    };
  }

  /** Унікальні категорії з БД, відсортовані. */
  async findCategories(): Promise<string[]> {
    const rows = await this.expenses
      .createQueryBuilder('e')
      .select('DISTINCT e.category', 'category')
      .orderBy('e.category', 'ASC')
      .getRawMany<{ category: string }>();
    return rows.map((row) => row.category);
  }

  /** Кількість і сума витрат за категоріями та машинами (GROUP BY у SQL). */
  async getStats(
    filter: BaseExpenseFilterDto,
  ): Promise<ExpenseStatsResponseDto> {
    const byCategoryQuery = this.filteredQuery(filter)
      .select('e.category', 'category')
      .addSelect('COUNT(e.id)', 'count')
      .addSelect(sumCentsSql('e.amount'), 'totalCents')
      .groupBy('e.category')
      .orderBy('"totalCents"', 'DESC')
      .addOrderBy('e.category', 'ASC');

    const byCarQuery = this.filteredQuery(filter)
      .select('c.slug', 'slug')
      .addSelect('c.name', 'name')
      .addSelect('COUNT(e.id)', 'count')
      .addSelect(sumCentsSql('e.amount'), 'totalCents')
      .groupBy('c.id')
      .orderBy('"totalCents"', 'DESC')
      .addOrderBy('c.name', 'ASC');

    const [categoryRows, carRows] = await Promise.all([
      byCategoryQuery.getRawMany<CategoryStatsRow>(),
      byCarQuery.getRawMany<CarStatsRow>(),
    ]);

    return {
      byCategory: categoryRows.map((row): CategoryStatsDto => ({
        category: row.category,
        count: Number(row.count),
        total: centsToAmount(row.totalCents),
      })),
      byCar: carRows.map((row): CarStatsDto => ({
        slug: row.slug,
        name: row.name,
        count: Number(row.count),
        total: centsToAmount(row.totalCents),
      })),
    };
  }

  /** Базовий запит expense e JOIN car c з усіма умовами фільтра. */
  private filteredQuery(
    filter: BaseExpenseFilterDto,
  ): SelectQueryBuilder<Expense> {
    const qb = this.expenses.createQueryBuilder('e').innerJoin('e.car', 'c');

    if (filter.car?.length) {
      qb.andWhere('c.slug IN (:...cars)', { cars: filter.car });
    }
    if (filter.country !== undefined) {
      qb.andWhere('c.country = :country', { country: filter.country });
    }
    if (filter.category?.length) {
      qb.andWhere('e.category IN (:...categories)', {
        categories: filter.category,
      });
    }
    if (filter.dateFrom !== undefined) {
      qb.andWhere('e.date >= :dateFrom', { dateFrom: filter.dateFrom });
    }
    if (filter.dateTo !== undefined) {
      qb.andWhere('e.date <= :dateTo', { dateTo: filter.dateTo });
    }
    if (filter.minAmount !== undefined) {
      qb.andWhere('e.amount >= :minAmount', { minAmount: filter.minAmount });
    }
    if (filter.maxAmount !== undefined) {
      qb.andWhere('e.amount <= :maxAmount', { maxAmount: filter.maxAmount });
    }
    if (filter.search !== undefined) {
      qb.andWhere(`ULOWER(e.description) LIKE :search ${LIKE_ESCAPE}`, {
        search: likeContains(filter.search),
      });
    }

    return qb;
  }
}
