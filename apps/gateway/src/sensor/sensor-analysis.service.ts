import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SensorEvent } from './sensor-event.entity';

export interface NearbySensorQuery {
  lat: number;
  lng: number;
  radiusKm: number;
  limit?: number;
}

export interface HighVibrationQuery {
  threshold: number;
  startTime?: Date;
  endTime?: Date;
  limit?: number;
}

export interface ClusterResult {
  clusterId: number;
  centerLat: number;
  centerLng: number;
  count: number;
  avgVibration: number;
  maxVibration: number;
}

@Injectable()
export class SensorAnalysisService {
  private readonly logger = new Logger(SensorAnalysisService.name);

  constructor(
    @InjectRepository(SensorEvent)
    private readonly repo: Repository<SensorEvent>,
  ) {}

  /**
   * Belirli bir noktanın yakınındaki sensör olaylarını bulur (PostGIS ST_DWithin)
   */
  async findNearbyEvents(query: NearbySensorQuery) {
    const { lat, lng, radiusKm = 10, limit = 100 } = query;

    // PostGIS: ST_DWithin kullanarak belirli yarıçap içindeki noktaları bul
    // radiusKm'i metreye çevir (1 km = 1000 m)
    const radiusMeters = radiusKm * 1000;

    const results = await this.repo
      .createQueryBuilder('event')
      .where(
        `ST_DWithin(
          event.geom::geography,
          ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography,
          :radius
        )`,
        { lng, lat, radius: radiusMeters },
      )
      .orderBy('event.timestamp', 'DESC')
      .limit(limit)
      .getMany();

    this.logger.verbose(
      `Found ${results.length} events within ${radiusKm}km of (${lat}, ${lng})`,
    );

    return results;
  }

  /**
   * Yüksek titreşim seviyesine sahip olayları bulur
   */
  async findHighVibrationEvents(query: HighVibrationQuery) {
    const {
      threshold = 5.0,
      startTime,
      endTime,
      limit = 100,
    } = query;

    const qb = this.repo
      .createQueryBuilder('event')
      .where('event.vibrationLevel >= :threshold', { threshold })
      .orderBy('event.vibrationLevel', 'DESC')
      .addOrderBy('event.timestamp', 'DESC')
      .limit(limit);

    if (startTime) {
      qb.andWhere('event.timestamp >= :startTime', { startTime });
    }

    if (endTime) {
      qb.andWhere('event.timestamp <= :endTime', { endTime });
    }

    const results = await qb.getMany();

    this.logger.verbose(
      `Found ${results.length} high vibration events (threshold: ${threshold})`,
    );

    return results;
  }

  /**
   * Son N dakika içindeki olayları getirir
   */
  async findRecentEvents(minutes: number = 60, limit: number = 1000) {
    const startTime = new Date();
    startTime.setMinutes(startTime.getMinutes() - minutes);

    const results = await this.repo
      .createQueryBuilder('event')
      .where('event.timestamp >= :startTime', { startTime })
      .orderBy('event.timestamp', 'DESC')
      .limit(limit)
      .getMany();

    this.logger.verbose(
      `Found ${results.length} events in last ${minutes} minutes`,
    );

    return results;
  }

  /**
   * PostGIS kullanarak DBSCAN benzeri clustering yapar
   * Yakındaki noktaları gruplar ve her cluster için istatistikler döner
   */
  async performClustering(
    distanceKm: number = 5,
    minPoints: number = 3,
    startTime?: Date,
  ): Promise<ClusterResult[]> {
    const distanceMeters = distanceKm * 1000;

    // PostGIS ST_ClusterDBSCAN veya manuel clustering
    // Basit bir yaklaşım: Her nokta için yakındaki noktaları bul ve grupla
    let timeFilter = '';
    const params: any = { distance: distanceMeters, minPoints };

    if (startTime) {
      timeFilter = 'AND event.timestamp >= :startTime';
      params.startTime = startTime;
    }

    // PostGIS ST_ClusterDBSCAN kullanarak clustering
    // Not: Bu fonksiyon PostGIS 2.3+ gerektirir
    const queryParams: any[] = [distanceMeters, minPoints];
    let query = `
      WITH clustered AS (
        SELECT
          id,
          sensor_id,
          vibration_level,
          timestamp,
          ST_ClusterDBSCAN(geom, $1, $2) OVER () AS cluster_id,
          ST_Y(geom::geometry) AS lat,
          ST_X(geom::geometry) AS lng
        FROM sensor_events
        WHERE 1=1
    `;

    if (startTime) {
      query += ' AND timestamp >= $3';
      queryParams.push(startTime);
    }

    query += `
      )
      SELECT
        cluster_id AS "clusterId",
        AVG(lat) AS "centerLat",
        AVG(lng) AS "centerLng",
        COUNT(*) AS count,
        AVG(vibration_level) AS "avgVibration",
        MAX(vibration_level) AS "maxVibration"
      FROM clustered
      WHERE cluster_id IS NOT NULL
      GROUP BY cluster_id
      ORDER BY count DESC, "maxVibration" DESC
      LIMIT 50
    `;

    try {
      const results = await this.repo.query(query, queryParams);

      this.logger.verbose(`Found ${results.length} clusters`);

      return results.map((r: any) => ({
        clusterId: r.clusterId,
        centerLat: parseFloat(r.centerLat),
        centerLng: parseFloat(r.centerLng),
        count: parseInt(r.count),
        avgVibration: parseFloat(r.avgVibration),
        maxVibration: parseFloat(r.maxVibration),
      }));
    } catch (error) {
      // Eğer ST_ClusterDBSCAN desteklenmiyorsa, alternatif bir yaklaşım kullan
      this.logger.warn(
        'ST_ClusterDBSCAN not available, using alternative clustering method',
      );
      return this.performSimpleClustering(distanceKm, minPoints, startTime);
    }
  }

  /**
   * Alternatif clustering yöntemi (ST_ClusterDBSCAN yoksa)
   */
  private async performSimpleClustering(
    distanceKm: number,
    minPoints: number,
    startTime?: Date,
  ): Promise<ClusterResult[]> {
    // Basit grid-based clustering
    const gridSize = distanceKm / 2; // Grid boyutu

    const queryParams: any[] = [gridSize, gridSize, minPoints];
    let query = `
      WITH grid AS (
        SELECT
          FLOOR(ST_Y(geom::geometry) / $1) * $1 AS grid_lat,
          FLOOR(ST_X(geom::geometry) / $2) * $2 AS grid_lng,
          vibration_level,
          ST_Y(geom::geometry) AS lat,
          ST_X(geom::geometry) AS lng
        FROM sensor_events
        WHERE 1=1
    `;

    if (startTime) {
      query += ' AND timestamp >= $4';
      queryParams.push(startTime);
    }

    query += `
      )
      SELECT
        grid_lat AS "centerLat",
        grid_lng AS "centerLng",
        COUNT(*) AS count,
        AVG(vibration_level) AS "avgVibration",
        MAX(vibration_level) AS "maxVibration"
      FROM grid
      GROUP BY grid_lat, grid_lng
      HAVING COUNT(*) >= $3
      ORDER BY count DESC, "maxVibration" DESC
      LIMIT 50
    `;

    const results = await this.repo.query(query, queryParams);

    return results.map((r: any, idx: number) => ({
      clusterId: idx + 1,
      centerLat: parseFloat(r.centerLat),
      centerLng: parseFloat(r.centerLng),
      count: parseInt(r.count),
      avgVibration: parseFloat(r.avgVibration),
      maxVibration: parseFloat(r.maxVibration),
    }));
  }

  /**
   * Bölgesel istatistikler (belirli bir bölge için)
   */
  async getRegionalStats(
    minLat: number,
    maxLat: number,
    minLng: number,
    maxLng: number,
    startTime?: Date,
  ) {
    const qb = this.repo
      .createQueryBuilder('event')
      .where(
        `ST_Within(
          event.geom::geometry,
          ST_MakeEnvelope(:minLng, :minLat, :maxLng, :maxLat, 4326)
        )`,
        { minLng, minLat, maxLng, maxLat },
      );

    if (startTime) {
      qb.andWhere('event.timestamp >= :startTime', { startTime });
    }

    const stats = await qb
      .select('COUNT(*)', 'count')
      .addSelect('AVG(event.vibrationLevel)', 'avgVibration')
      .addSelect('MAX(event.vibrationLevel)', 'maxVibration')
      .addSelect('MIN(event.vibrationLevel)', 'minVibration')
      .getRawOne();

    return {
      count: parseInt(stats.count) || 0,
      avgVibration: parseFloat(stats.avgVibration) || 0,
      maxVibration: parseFloat(stats.maxVibration) || 0,
      minVibration: parseFloat(stats.minVibration) || 0,
    };
  }

  /**
   * Sensör bazında istatistikler
   */
  async getSensorStats(sensorId: string, hours: number = 24) {
    const startTime = new Date();
    startTime.setHours(startTime.getHours() - hours);

    const stats = await this.repo
      .createQueryBuilder('event')
      .where('event.sensorId = :sensorId', { sensorId })
      .andWhere('event.timestamp >= :startTime', { startTime })
      .select('COUNT(*)', 'count')
      .addSelect('AVG(event.vibrationLevel)', 'avgVibration')
      .addSelect('MAX(event.vibrationLevel)', 'maxVibration')
      .addSelect('MIN(event.vibrationLevel)', 'minVibration')
      .addSelect('ST_Y(event.geom::geometry)', 'lat')
      .addSelect('ST_X(event.geom::geometry)', 'lng')
      .getRawOne();

    if (!stats || parseInt(stats.count) === 0) {
      return null;
    }

    return {
      sensorId,
      count: parseInt(stats.count),
      avgVibration: parseFloat(stats.avgVibration),
      maxVibration: parseFloat(stats.maxVibration),
      minVibration: parseFloat(stats.minVibration),
      lat: parseFloat(stats.lat),
      lng: parseFloat(stats.lng),
    };
  }
}

