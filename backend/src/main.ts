import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { env } from './config/env';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Kafka microservice (consumer)
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: env.kafka.clientId,
        brokers: env.kafka.brokers,
      },
      consumer: {
        groupId: env.kafka.groupId,
      },
    },
  });

  await app.startAllMicroservices();

  await app.listen(env.apiPort);
  const url = await app.getUrl();
  // eslint-disable-next-line no-console
  console.log(`HTTP server running at ${url}`);
  // eslint-disable-next-line no-console
  console.log(
    `Kafka consumer connected (clientId=${env.kafka.clientId}, groupId=${env.kafka.groupId})`,
  );
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Fatal bootstrap error', err);
  process.exit(1);
});

