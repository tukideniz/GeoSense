import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SensorEvent } from './sensor-event.entity';

export interface SensorMessage {
  sensor_id: string;
  lat: number;
  lng: number;
  vibration_level: number;
  timestamp: string;
}

@Injectable()
export class SensorEventService {
  private readonly logger = new Logger(SensorEventService.name);

  constructor(
    @InjectRepository(SensorEvent)
    private readonly repo: Repository<SensorEvent>,
  ) {}

  async saveFromMessage(message: SensorMessage) {
    const event = this.repo.create({
      sensorId: message.sensor_id,
      vibrationLevel: message.vibration_level,
      timestamp: new Date(message.timestamp),
      geom: { type: 'Point', coordinates: [message.lng, message.lat] },
    });

    await this.repo.save(event);
    this.logger.verbose(
      `Saved sensor event ${event.sensorId} @ (${message.lat}, ${message.lng})`,
    );
    return event;
  }

  async findById(id: number) {
    return this.repo.findOne({ where: { id } });
  }

  async findAll(limit: number = 100) {
    return this.repo.find({
      order: { timestamp: 'DESC' },
      take: limit,
    });
  }
}

