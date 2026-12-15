import { Controller, Get, Param, Query } from '@nestjs/common';
import { ExpenseResponseDto } from '../expenses/dto/expense-response.dto';
import { CarsService } from './cars.service';
import { CarFilterDto } from './dto/car-filter.dto';
import { CarResponseDto } from './dto/car-response.dto';

@Controller('cars')
export class CarsController {
  constructor(private readonly carsService: CarsService) {}

  @Get()
  findAll(@Query() filter: CarFilterDto): Promise<CarResponseDto[]> {
    return this.carsService.findAll(filter);
  }

  @Get('countries')
  findCountries(): Promise<string[]> {
    return this.carsService.findCountries();
  }

  @Get(':slug/expenses')
  findExpenses(@Param('slug') slug: string): Promise<ExpenseResponseDto[]> {
    return this.carsService.findExpensesBySlug(slug);
  }
}
