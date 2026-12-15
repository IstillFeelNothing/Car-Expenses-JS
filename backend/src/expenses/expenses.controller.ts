import { Controller, Get, Query } from '@nestjs/common';
import { ExpenseFilterDto } from './dto/expense-filter.dto';
import { ExpenseListResponseDto } from './dto/expense-list-response.dto';
import { ExpensesService } from './expenses.service';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  findAll(@Query() filter: ExpenseFilterDto): Promise<ExpenseListResponseDto> {
    return this.expensesService.findAll(filter);
  }
}
