export class CategoryStatsDto {
  category: string;
  count: number;
  total: number;
}

export class CarStatsDto {
  slug: string;
  name: string;
  count: number;
  total: number;
}

export class ExpenseStatsResponseDto {
  byCategory: CategoryStatsDto[];
  byCar: CarStatsDto[];
}
