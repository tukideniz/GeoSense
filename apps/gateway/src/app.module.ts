import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { SensorModule } from './sensor/sensor.module';
import { DatabaseModule } from './database/database.module';

@Module({
  imports: [DatabaseModule, SensorModule],
  controllers: [HealthController],
})
export class AppModule {}

