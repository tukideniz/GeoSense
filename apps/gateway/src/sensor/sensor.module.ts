import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SensorConsumer } from './sensor.consumer';
import { KafkaManualConsumer } from './kafka-manual.consumer';
import { SensorEvent } from './sensor-event.entity';
import { SensorEventService } from './sensor-event.service';
import { SensorAnalysisService } from './sensor-analysis.service';
import { SensorController } from './sensor.controller';

@Module({
  imports: [TypeOrmModule.forFeature([SensorEvent])],
  providers: [SensorConsumer, KafkaManualConsumer, SensorEventService, SensorAnalysisService],
  controllers: [SensorController],
})
export class SensorModule {}

