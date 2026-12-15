import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { trimToUndefined } from '../../common/utils/transform';

export class CarFilterDto {
  @ApiPropertyOptional({
    description: 'Країна (точний збіг)',
    example: 'Germany',
  })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString({ message: 'Країна має бути рядком.' })
  @MaxLength(100, { message: 'Країна не може бути довшою за 100 символів.' })
  country?: string;

  @ApiPropertyOptional({
    description: 'Пошук за назвою без урахування регістру',
    example: 'to',
  })
  @IsOptional()
  @Transform(trimToUndefined)
  @IsString({ message: 'Пошуковий запит має бути рядком.' })
  @MaxLength(100, {
    message: 'Пошуковий запит не може бути довшим за 100 символів.',
  })
  search?: string;
}
