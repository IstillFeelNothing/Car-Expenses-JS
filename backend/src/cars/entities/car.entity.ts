import { IsNotEmpty, Matches, MaxLength } from 'class-validator';
import {
  Check,
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Expense } from '../../expenses/entities/expense.entity';

/** Дозволені символи slug: малі латинські літери, цифри та дефіс. */
export const CAR_SLUG_PATTERN = /^[a-z0-9-]+$/;

export function isValidCarSlug(slug: string): boolean {
  return CAR_SLUG_PATTERN.test(slug);
}

@Entity('car')
@Check('chk_car_slug', `"slug" <> '' AND "slug" NOT GLOB '*[^a-z0-9-]*'`)
export class Car {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  @IsNotEmpty()
  @MaxLength(50)
  @Matches(CAR_SLUG_PATTERN, {
    message:
      'Slug може містити лише малі латинські літери a-z, цифри та дефіс.',
  })
  slug: string;

  @Column({ type: 'varchar', length: 100 })
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @Column({ type: 'varchar', length: 100 })
  @IsNotEmpty()
  @MaxLength(100)
  country: string;

  @OneToMany(() => Expense, (expense) => expense.car, { cascade: true })
  expenses: Expense[];
}
