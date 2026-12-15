import { ApiProperty } from '@nestjs/swagger';
import { Expense } from '../entities/expense.entity';

export class ExpenseCarDto {
  @ApiProperty({ example: 'toyota' })
  slug: string;

  @ApiProperty({ example: 'Toyota' })
  name: string;
}

export class ExpenseResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1250.5, description: 'Сума, грн (2 знаки)' })
  amount: number;

  @ApiProperty({ example: 'Пальне' })
  category: string;

  @ApiProperty({ example: '2026-11-03', format: 'date' })
  date: string;

  @ApiProperty({ example: 'Повний бак', nullable: true, type: String })
  description: string | null;

  @ApiProperty({ type: ExpenseCarDto })
  car: ExpenseCarDto;

  static fromEntity(expense: Expense): ExpenseResponseDto {
    return {
      id: expense.id,
      amount: expense.amount,
      category: expense.category,
      date: expense.date,
      description: expense.description,
      car: { slug: expense.car.slug, name: expense.car.name },
    };
  }
}
