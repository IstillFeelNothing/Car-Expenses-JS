import { ExpenseResponseDto } from './expense-response.dto';

export class ExpenseListResponseDto {
  items: ExpenseResponseDto[];
  total: number;
  page: number;
  limit: number;
  totalAmount: number;
}
