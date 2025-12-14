import { Injectable, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { SensorEventService, SensorMessage } from './sensor-event.service';

@Injectable()
export class SensorConsumer {
  private readonly logger = new Logger(SensorConsumer.name);

  constructor(private readonly sensorService: SensorEventService) {}

  @MessagePattern('sensor-data')
  async handleSensorData(@Payload() message: any) {
    try {
      this.logger.log(`📨 Received message from Kafka: ${JSON.stringify(message).substring(0, 200)}`);
      
      const payload = this.parseMessage(message);
      if (!payload) {
        this.logger.warn(`⚠️ Received empty/invalid payload from Kafka. Message type: ${typeof message}, Message keys: ${message ? Object.keys(message).join(', ') : 'null'}, Message value: ${message?.value ? (typeof message.value === 'string' ? message.value.substring(0, 100) : message.value.toString().substring(0, 100)) : 'null'}`);
        return;
      }

      this.logger.log(`✅ Parsed payload: sensorId=${payload.sensor_id}, lat=${payload.lat}, lng=${payload.lng}, vibration=${payload.vibration_level}`);
      
      const savedEvent = await this.sensorService.saveFromMessage(payload);
      this.logger.log(`💾 Saved sensor event ID=${savedEvent.id}, sensorId=${savedEvent.sensorId}`);
    } catch (err) {
      this.logger.error(`❌ Failed to process sensor data: ${err.message}`, err.stack);
    }
  }

  private parseMessage(message: any): SensorMessage | null {
    if (!message) return null;

    // Nest Kafka payloads often come as { value: Buffer }
    if (typeof message === 'string') {
      return JSON.parse(message) as SensorMessage;
    }

    if (typeof message?.value === 'string') {
      return JSON.parse(message.value) as SensorMessage;
    }

    if (message?.value) {
      return JSON.parse(message.value.toString()) as SensorMessage;
    }

    // Fallback: if already object-shaped
    if (message.sensor_id && message.lat && message.lng) {
      return message as SensorMessage;
    }

    return null;
  }
}

