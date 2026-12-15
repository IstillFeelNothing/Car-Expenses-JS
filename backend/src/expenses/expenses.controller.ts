import { Controller, Get, Query } from '@nestjs/common';
import {
  BaseExpenseFilterDto,
  ExpenseFilterDto,
} from './dto/expense-filter.dto';
import { ExpenseListResponseDto } from './dto/expense-list-response.dto';
import { ExpenseStatsResponseDto } from './dto/expense-stats-response.dto';
import { ExpensesService } from './expenses.service';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  findAll(@Query() filter: ExpenseFilterDto): Promise<ExpenseListResponseDto> {
    return this.expensesService.findAll(filter);
  }

  @Get('categories')
  findCategories(): Promise<string[]> {
    return this.expensesService.findCategories();
  }

  @Get('stats')
  getStats(
    @Query() filter: BaseExpenseFilterDto,
  ): Promise<ExpenseStatsResponseDto> {
    return this.expensesService.getStats(filter);
  }
}
