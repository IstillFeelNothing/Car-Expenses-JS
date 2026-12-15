import { INestApplication, ValidationPipe } from '@nestjs/common';

/**
 * Спільні налаштування застосунку: використовуються і в main.ts, і в e2e-тестах,
 * щоб тести перевіряли ту саму конфігурацію, що працює в бою.
 */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      stopAtFirstError: true,
    }),
  );
  app.enableCors({ origin: 'http://localhost:5173' });
}
