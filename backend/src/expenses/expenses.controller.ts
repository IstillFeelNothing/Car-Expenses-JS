import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/filters/error-response.dto';
import {
  BaseExpenseFilterDto,
  ExpenseFilterDto,
} from './dto/expense-filter.dto';
import { ExpenseListResponseDto } from './dto/expense-list-response.dto';
import { ExpenseStatsResponseDto } from './dto/expense-stats-response.dto';
import { ExpensesService } from './expenses.service';

@ApiTags('expenses')
@ApiBadRequestResponse({
  type: ErrorResponseDto,
  description: 'Невалідні параметри',
})
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  @ApiOperation({ summary: 'Витрати з фільтрами, сортуванням і пагінацією' })
  @ApiOkResponse({ type: ExpenseListResponseDto })
  findAll(@Query() filter: ExpenseFilterDto): Promise<ExpenseListResponseDto> {
    return this.expensesService.findAll(filter);
  }

  @Get('categories')
  @ApiOperation({ summary: 'Унікальні категорії, відсортовані' })
  @ApiOkResponse({ type: [String], schema: { example: ['Мийка', 'Пальне'] } })
  findCategories(): Promise<string[]> {
    return this.expensesService.findCategories();
  }

  @Get('stats')
  @ApiOperation({ summary: 'Статистика за категоріями й машинами з фільтрами' })
  @ApiOkResponse({ type: ExpenseStatsResponseDto })
  getStats(
    @Query() filter: BaseExpenseFilterDto,
  ): Promise<ExpenseStatsResponseDto> {
    return this.expensesService.getStats(filter);
  }
}
