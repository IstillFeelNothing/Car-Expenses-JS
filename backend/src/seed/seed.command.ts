import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { SeedService } from './seed.service';

/** `npm run seed`: повністю очищає таблиці й заповнює їх заново. */
async function run(): Promise<void> {
  // Автосід тут зайвий: таблиці однаково буде перезаповнено.
  process.env.AUTO_SEED = 'off';
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['log', 'error', 'warn'],
  });
  try {
    await app.get(SeedService).reseed();
  } finally {
    await app.close();
  }
}

run().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
