import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { CAR_SLUG_PATTERN } from '../../cars/entities/car.entity';
import {
  commaSeparatedList,
  toNumber,
  trimToUndefined,
} from '../../common/utils/transform';
import { IsIsoDate } from '../../common/validators/is-iso-date.validator';
import { IsNotLessThan } from '../../common/validators/is-not-less-than.validator';

export const EXPENSE_SORT_FIELDS = ['date', 'amount', 'category'] as const;
export type ExpenseSortField = (typeof EXPENSE_SORT_FIELDS)[number];

export const SORT_ORDERS = ['asc', 'desc'] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

const AMOUNT_FORMAT = {
  allowNaN: false,
  allowInfinity: false,
  maxDecimalPlaces: 2,
};

/*
 * Порядок декораторів важливий: class-validator перевіряє їх знизу вгору,
 * а ValidationPipe працює зі stopAtFirstError. Тому перевірка типу стоїть
 * найнижче, і для "abc" користувач побачить «має бути числом», а не
 * «не може бути від'ємною».
 */

/** Фільтри витрат: спільні для /api/expenses і /api/expenses/stats. */
export class BaseExpenseFilterDto {
  @IsOptional()
  @Transform(commaSeparatedList)
  @Matches(CAR_SLUG_PATTERN, {
    each: true,
    message: 'Slug машини може містити лише a-z, 0-9 та дефіс.',
  })
  @ArrayMaxSize(50, { message: 'Забагато машин у фільтрі (максимум 50).' })
  car?: string[];

  @IsOptional()
  @Transform(trimToUndefined)
  @MaxLength(100, { message: 'Країна не може бути довшою за 100 символів.' })
  @IsString({ message: 'Країна має бути рядком.' })
  country?: string;

  @IsOptional()
  @Transform(commaSeparatedList)
  @MaxLength(50, {
    each: true,
    message: 'Категорія не може бути довшою за 50 символів.',
  })
  @ArrayMaxSize(50, { message: 'Забагато категорій у фільтрі (максимум 50).' })
  category?: string[];

  @IsOptional()
  @Transform(trimToUndefined)
  @IsIsoDate()
  dateFrom?: string;

  @IsOptional()
  @Transform(trimToUndefined)
  @IsNotLessThan('dateFrom', {
    message: 'Дата «від» не може бути пізнішою за дату «до».',
  })
  @IsIsoDate()
  dateTo?: string;

  @IsOptional()
  @Transform(toNumber)
  @Min(0, { message: 'Сума «від» не може бути від’ємною.' })
  @IsNumber(AMOUNT_FORMAT, {
    message: 'Сума «від» має бути числом з не більш як 2 знаками після коми.',
  })
  minAmount?: number;

  @IsOptional()
  @Transform(toNumber)
  @IsNotLessThan('minAmount', {
    message: 'Сума «від» не може бути більшою за суму «до».',
  })
  @Min(0, { message: 'Сума «до» не може бути від’ємною.' })
  @IsNumber(AMOUNT_FORMAT, {
    message: 'Сума «до» має бути числом з не більш як 2 знаками після коми.',
  })
  maxAmount?: number;

  @IsOptional()
  @Transform(trimToUndefined)
  @MaxLength(100, {
    message: 'Пошуковий запит не може бути довшим за 100 символів.',
  })
  @IsString({ message: 'Пошуковий запит має бути рядком.' })
  search?: string;
}

/** Фільтри, сортування й пагінація для /api/expenses. */
export class ExpenseFilterDto extends BaseExpenseFilterDto {
  @IsOptional()
  @Transform(trimToUndefined)
  @IsIn(EXPENSE_SORT_FIELDS, {
    message: `Сортування можливе лише за полями: ${EXPENSE_SORT_FIELDS.join(', ')}.`,
  })
  sort?: ExpenseSortField;

  @IsOptional()
  @Transform(trimToUndefined)
  @IsIn(SORT_ORDERS, { message: 'Напрям сортування має бути asc або desc.' })
  order?: SortOrder;

  @IsOptional()
  @Transform(toNumber)
  @Min(1, { message: 'Номер сторінки має бути не меншим за 1.' })
  @IsInt({ message: 'Номер сторінки має бути цілим числом.' })
  page?: number;

  @IsOptional()
  @Transform(toNumber)
  @Max(MAX_LIMIT, { message: 'Ліміт має бути від 1 до 100.' })
  @Min(1, { message: 'Ліміт має бути від 1 до 100.' })
  @IsInt({ message: 'Ліміт має бути цілим числом.' })
  limit?: number;
}
