import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { env } from './config/env';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS
  app.enableCors();

  // Kafka microservice (consumer) - wrapped in try-catch to allow HTTP server to start even if Kafka fails
  try {
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.KAFKA,
      options: {
        client: {
          clientId: env.kafka.clientId,
          brokers: env.kafka.brokers,
          retry: {
            retries: 5,
            initialRetryTime: 1000,
            maxRetryTime: 5000,
          },
        },
        consumer: {
          groupId: env.kafka.groupId,
          allowAutoTopicCreation: true,
        },
      },
    });

    await app.startAllMicroservices();
    // eslint-disable-next-line no-console
    console.log(
      `✅ Kafka consumer connected (clientId=${env.kafka.clientId}, groupId=${env.kafka.groupId})`,
    );
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('⚠️ Kafka connection failed, but HTTP server will continue:', error.message);
  }

  await app.listen(env.apiPort);
  const url = await app.getUrl();
  // eslint-disable-next-line no-console
  console.log(`🚀 HTTP server running at ${url}`);
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Fatal bootstrap error', err);
  process.exit(1);
});

