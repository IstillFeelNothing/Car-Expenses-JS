import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/filters/error-response.dto';
import { ExpenseResponseDto } from '../expenses/dto/expense-response.dto';
import { CarsService } from './cars.service';
import { CarFilterDto } from './dto/car-filter.dto';
import { CarResponseDto } from './dto/car-response.dto';

@ApiTags('cars')
@ApiBadRequestResponse({
  type: ErrorResponseDto,
  description: 'Невалідні параметри',
})
@Controller('cars')
export class CarsController {
  constructor(private readonly carsService: CarsService) {}

  @Get()
  @ApiOperation({ summary: 'Машини з кількістю й сумою витрат' })
  @ApiOkResponse({ type: [CarResponseDto] })
  findAll(@Query() filter: CarFilterDto): Promise<CarResponseDto[]> {
    return this.carsService.findAll(filter);
  }

  @Get('countries')
  @ApiOperation({ summary: 'Унікальні країни, відсортовані' })
  @ApiOkResponse({ type: [String], schema: { example: ['Germany', 'Japan'] } })
  findCountries(): Promise<string[]> {
    return this.carsService.findCountries();
  }

  @Get(':slug/expenses')
  @ApiOperation({ summary: 'Витрати машини (date DESC, id DESC)' })
  @ApiParam({ name: 'slug', example: 'toyota' })
  @ApiOkResponse({ type: [ExpenseResponseDto] })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: 'Машину не знайдено',
  })
  findExpenses(@Param('slug') slug: string): Promise<ExpenseResponseDto[]> {
    return this.carsService.findExpensesBySlug(slug);
  }
}
