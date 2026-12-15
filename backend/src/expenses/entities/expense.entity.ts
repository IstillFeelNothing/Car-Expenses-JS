import {
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
} from 'class-validator';
import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Car } from '../../cars/entities/car.entity';
import { decimalTransformer } from '../../common/transformers/decimal.transformer';
import { IsNotFutureDate } from '../../common/validators/is-not-future-date.validator';

export const MAX_EXPENSE_AMOUNT = 1_000_000;

@Entity('expense')
@Check(
  'chk_expense_amount',
  `"amount" > 0 AND "amount" <= ${MAX_EXPENSE_AMOUNT}`,
)
export class Expense {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Car, (car) => car.expenses, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'car_id' })
  @Index('idx_expense_car')
  car: Car;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalTransformer,
  })
  @IsPositive({ message: 'Сума має бути більшою за нуль.' })
  @Max(MAX_EXPENSE_AMOUNT, { message: 'Сума не може перевищувати 1 000 000.' })
  amount: number;

  @Column({ type: 'varchar', length: 50 })
  @Index('idx_expense_category')
  @IsNotEmpty()
  @MaxLength(50)
  category: string;

  @Column({ type: 'date' })
  @Index('idx_expense_date')
  @IsNotFutureDate()
  date: string;

  @Column({ type: 'text', nullable: true })
  @IsOptional()
  @IsString()
  description: string | null;
}
