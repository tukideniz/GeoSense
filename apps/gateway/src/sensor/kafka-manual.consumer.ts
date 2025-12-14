import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Kafka } from 'kafkajs';
import { SensorEventService } from './sensor-event.service';
import { env } from '../config/env';

@Injectable()
export class KafkaManualConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaManualConsumer.name);
  private kafka: Kafka;
  private consumer: any;
  private isRunning = false;

  constructor(private readonly sensorService: SensorEventService) {
    this.kafka = new Kafka({
      clientId: `${env.kafka.clientId}-manual`,
      brokers: env.kafka.brokers,
      retry: {
        retries: 5,
        initialRetryTime: 1000,
        maxRetryTime: 5000,
      },
    });

    this.consumer = this.kafka.consumer({
      groupId: `${env.kafka.groupId}-manual`,
      allowAutoTopicCreation: true,
    });
  }

  async onModuleInit() {
    try {
      this.logger.log('🔄 Starting manual Kafka consumer...');
      
      await this.consumer.connect();
      this.logger.log('✅ Connected to Kafka broker');

      await this.consumer.subscribe({
        topic: 'sensor-data',
        fromBeginning: false,
      });
      this.logger.log('✅ Subscribed to topic: sensor-data');

      this.isRunning = true;
      this.startConsuming();
    } catch (error) {
      this.logger.error(`❌ Failed to start manual Kafka consumer: ${error.message}`, error.stack);
    }
  }

  private async startConsuming() {
    if (!this.isRunning) return;

    try {
      await this.consumer.run({
        eachMessage: async ({ topic, partition, message }: any) => {
          try {
            this.logger.log(`📨 [Manual Consumer] Received message from topic=${topic}, partition=${partition}, offset=${message.offset}`);

            let payload: any;
            const messageValue = message.value;

            if (!messageValue) {
              this.logger.warn('⚠️ Message value is null or undefined');
              return;
            }

            // Parse message value
            if (Buffer.isBuffer(messageValue)) {
              payload = JSON.parse(messageValue.toString('utf-8'));
            } else if (typeof messageValue === 'string') {
              payload = JSON.parse(messageValue);
            } else {
              payload = messageValue;
            }

            if (!payload || !payload.sensor_id) {
              this.logger.warn(`⚠️ Invalid payload structure: ${JSON.stringify(payload).substring(0, 200)}`);
              return;
            }

            this.logger.log(
              `✅ [Manual Consumer] Parsed payload: sensorId=${payload.sensor_id}, ` +
              `lat=${payload.lat}, lng=${payload.lng}, vibration=${payload.vibration_level}`
            );

            const savedEvent = await this.sensorService.saveFromMessage(payload);
            this.logger.log(
              `💾 [Manual Consumer] Saved sensor event ID=${savedEvent.id}, sensorId=${savedEvent.sensorId}`
            );
          } catch (error) {
            this.logger.error(
              `❌ [Manual Consumer] Failed to process message: ${error.message}`,
              error.stack
            );
          }
        },
      });

      this.logger.log('✅ Manual Kafka consumer is running and listening for messages');
    } catch (error) {
      this.logger.error(`❌ Error in manual consumer: ${error.message}`, error.stack);
      this.isRunning = false;
    }
  }

  async onModuleDestroy() {
    this.isRunning = false;
    try {
      await this.consumer?.disconnect();
      this.logger.log('✅ Manual Kafka consumer disconnected');
    } catch (error) {
      this.logger.error(`❌ Error disconnecting manual consumer: ${error.message}`);
    }
  }
}

