import { Expense } from '../entities/expense.entity';

export class ExpenseCarDto {
  slug: string;
  name: string;
}

export class ExpenseResponseDto {
  id: number;
  amount: number;
  category: string;
  date: string;
  description: string | null;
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
