import {
  Controller,
  Get,
  Query,
  Param,
  ParseFloatPipe,
  ParseIntPipe,
  DefaultValuePipe,
  BadRequestException,
} from '@nestjs/common';
import { SensorEventService } from './sensor-event.service';
import { SensorAnalysisService } from './sensor-analysis.service';

@Controller('sensors')
export class SensorController {
  constructor(
    private readonly sensorService: SensorEventService,
    private readonly analysisService: SensorAnalysisService,
  ) {}

  /**
   * GET /sensors/events
   * Son N dakika içindeki tüm olayları listeler
   */
  @Get('events')
  async getEvents(
    @Query('minutes', new DefaultValuePipe(60), ParseIntPipe) minutes: number,
    @Query('limit', new DefaultValuePipe(100), ParseIntPipe) limit: number,
  ) {
    if (minutes < 1 || minutes > 1440) {
      throw new BadRequestException('Minutes must be between 1 and 1440');
    }
    if (limit < 1 || limit > 10000) {
      throw new BadRequestException('Limit must be between 1 and 10000');
    }

    const events = await this.analysisService.findRecentEvents(minutes, limit);
    return {
      count: events.length,
      minutes,
      events: events.map((e) => ({
        id: e.id,
        sensorId: e.sensorId,
        lat: e.geom.coordinates[1],
        lng: e.geom.coordinates[0],
        vibrationLevel: e.vibrationLevel,
        timestamp: e.timestamp,
      })),
    };
  }

  /**
   * GET /sensors/events/:id
   * Belirli bir olayı getirir
   */
  @Get('events/:id')
  async getEventById(@Param('id', ParseIntPipe) id: number) {
    const event = await this.sensorService.findById(id);
    if (!event) {
      throw new BadRequestException(`Event with ID ${id} not found`);
    }

    return {
      id: event.id,
      sensorId: event.sensorId,
      lat: event.geom.coordinates[1],
      lng: event.geom.coordinates[0],
      vibrationLevel: event.vibrationLevel,
      timestamp: event.timestamp,
      createdAt: event.createdAt,
    };
  }

  /**
   * GET /sensors/nearby
   * Belirli bir noktanın yakınındaki sensör olaylarını bulur
   * Query params: lat, lng, radiusKm (optional, default: 10), limit (optional, default: 100)
   */
  @Get('nearby')
  async getNearbyEvents(
    @Query('lat', ParseFloatPipe) lat: number,
    @Query('lng', ParseFloatPipe) lng: number,
    @Query('radiusKm', new DefaultValuePipe(10), ParseFloatPipe)
    radiusKm: number,
    @Query('limit', new DefaultValuePipe(100), ParseIntPipe) limit: number,
  ) {
    if (lat < -90 || lat > 90) {
      throw new BadRequestException('Latitude must be between -90 and 90');
    }
    if (lng < -180 || lng > 180) {
      throw new BadRequestException('Longitude must be between -180 and 180');
    }
    if (radiusKm < 0.1 || radiusKm > 1000) {
      throw new BadRequestException('Radius must be between 0.1 and 1000 km');
    }

    const events = await this.analysisService.findNearbyEvents({
      lat,
      lng,
      radiusKm,
      limit,
    });

    return {
      count: events.length,
      center: { lat, lng },
      radiusKm,
      events: events.map((e) => ({
        id: e.id,
        sensorId: e.sensorId,
        lat: e.geom.coordinates[1],
        lng: e.geom.coordinates[0],
        vibrationLevel: e.vibrationLevel,
        timestamp: e.timestamp,
      })),
    };
  }

  /**
   * GET /sensors/high-vibration
   * Yüksek titreşim seviyesine sahip olayları bulur
   * Query params: threshold (optional, default: 5.0), minutes (optional)
   */
  @Get('high-vibration')
  async getHighVibrationEvents(
    @Query('threshold', new DefaultValuePipe(5.0), ParseFloatPipe)
    threshold: number,
    @Query('minutes', new DefaultValuePipe(60), ParseIntPipe) minutes: number,
    @Query('limit', new DefaultValuePipe(100), ParseIntPipe) limit: number,
  ) {
    if (threshold < 0) {
      throw new BadRequestException('Threshold must be positive');
    }

    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() - minutes);

    const events = await this.analysisService.findHighVibrationEvents({
      threshold,
      startTime,
      limit,
    });

    return {
      count: events.length,
      threshold,
      timeWindow: `${minutes} minutes`,
      events: events.map((e) => ({
        id: e.id,
        sensorId: e.sensorId,
        lat: e.geom.coordinates[1],
        lng: e.geom.coordinates[0],
        vibrationLevel: e.vibrationLevel,
        timestamp: e.timestamp,
      })),
    };
  }

  /**
   * GET /sensors/clusters
   * PostGIS kullanarak clustering analizi yapar
   * Query params: distanceKm (optional, default: 5), minPoints (optional, default: 3), minutes (optional)
   */
  @Get('clusters')
  async getClusters(
    @Query('distanceKm', new DefaultValuePipe(5), ParseFloatPipe)
    distanceKm: number,
    @Query('minPoints', new DefaultValuePipe(3), ParseIntPipe) minPoints: number,
    @Query('minutes', new DefaultValuePipe(60), ParseIntPipe) minutes: number,
  ) {
    if (distanceKm < 0.1 || distanceKm > 100) {
      throw new BadRequestException('Distance must be between 0.1 and 100 km');
    }
    if (minPoints < 2) {
      throw new BadRequestException('MinPoints must be at least 2');
    }

    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() - minutes);

    const clusters = await this.analysisService.performClustering(
      distanceKm,
      minPoints,
      startTime,
    );

    return {
      count: clusters.length,
      parameters: { distanceKm, minPoints, timeWindow: `${minutes} minutes` },
      clusters,
    };
  }

  /**
   * GET /sensors/stats/regional
   * Belirli bir bölge için istatistikler
   * Query params: minLat, maxLat, minLng, maxLng, minutes (optional)
   */
  @Get('stats/regional')
  async getRegionalStats(
    @Query('minLat', ParseFloatPipe) minLat: number,
    @Query('maxLat', ParseFloatPipe) maxLat: number,
    @Query('minLng', ParseFloatPipe) minLng: number,
    @Query('maxLng', ParseFloatPipe) maxLng: number,
    @Query('minutes', new DefaultValuePipe(60), ParseIntPipe) minutes: number,
  ) {
    if (minLat >= maxLat || minLng >= maxLng) {
      throw new BadRequestException('Invalid bounding box coordinates');
    }

    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() - minutes);

    const stats = await this.analysisService.getRegionalStats(
      minLat,
      maxLat,
      minLng,
      maxLng,
      startTime,
    );

    return {
      region: { minLat, maxLat, minLng, maxLng },
      timeWindow: `${minutes} minutes`,
      stats,
    };
  }

  /**
   * GET /sensors/stats/:sensorId
   * Belirli bir sensör için istatistikler
   * Query params: hours (optional, default: 24)
   */
  @Get('stats/:sensorId')
  async getSensorStats(
    @Param('sensorId') sensorId: string,
    @Query('hours', new DefaultValuePipe(24), ParseIntPipe) hours: number,
  ) {
    if (hours < 1 || hours > 720) {
      throw new BadRequestException('Hours must be between 1 and 720');
    }

    const stats = await this.analysisService.getSensorStats(sensorId, hours);

    if (!stats) {
      return {
        sensorId,
        message: 'No data found for this sensor in the specified time window',
      };
    }

    return {
      sensorId,
      timeWindow: `${hours} hours`,
      stats,
    };
  }
}

