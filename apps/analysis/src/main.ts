import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const port = Number(process.env.ANALYSIS_PORT || 3010);
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`Analysis service running on http://localhost:${port}`);
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Analysis bootstrap error', err);
  process.exit(1);
});

