import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CarsModule } from './cars/cars.module';
import { databaseConfig } from './config/database.config';
import { ExpensesModule } from './expenses/expenses.module';
import { SeedModule } from './seed/seed.module';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({ useFactory: databaseConfig }),
    CarsModule,
    ExpensesModule,
    SeedModule,
  ],
})
export class AppModule {}
