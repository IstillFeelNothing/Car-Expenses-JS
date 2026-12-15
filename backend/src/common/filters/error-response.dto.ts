import { ApiProperty } from '@nestjs/swagger';

/** Формат помилки для документації Swagger. */
export class ErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({ example: 'Дата «від» не може бути пізнішою за дату «до».' })
  message: string;

  @ApiProperty({ example: 'Bad Request' })
  error: string;
}
