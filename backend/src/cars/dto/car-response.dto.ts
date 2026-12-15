import { ApiProperty } from '@nestjs/swagger';

export class CarResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'toyota' })
  slug: string;

  @ApiProperty({ example: 'Toyota' })
  name: string;

  @ApiProperty({ example: 'Japan' })
  country: string;

  @ApiProperty({ example: 10, description: 'Кількість витрат' })
  expensesCount: number;

  @ApiProperty({ example: 56947.41, description: 'Сума витрат, грн' })
  expensesTotal: number;
}
