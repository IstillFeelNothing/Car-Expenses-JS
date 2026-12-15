import { ApiProperty } from '@nestjs/swagger';

export class CategoryStatsDto {
  @ApiProperty({ example: 'Пальне' })
  category: string;

  @ApiProperty({ example: 39 })
  count: number;

  @ApiProperty({ example: 67050.38 })
  total: number;
}

export class CarStatsDto {
  @ApiProperty({ example: 'toyota' })
  slug: string;

  @ApiProperty({ example: 'Toyota' })
  name: string;

  @ApiProperty({ example: 10 })
  count: number;

  @ApiProperty({ example: 56947.41 })
  total: number;
}

export class ExpenseStatsResponseDto {
  @ApiProperty({ type: [CategoryStatsDto] })
  byCategory: CategoryStatsDto[];

  @ApiProperty({ type: [CarStatsDto] })
  byCar: CarStatsDto[];
}
