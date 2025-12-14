import { Column, Entity, PrimaryGeneratedColumn, Index } from 'typeorm';

type PointGeometry = { type: 'Point'; coordinates: [number, number] };

@Entity({ name: 'sensor_events' })
export class SensorEvent {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ name: 'sensor_id', type: 'varchar', length: 50 })
  sensorId!: string;

  @Column({ name: 'vibration_level', type: 'double precision' })
  vibrationLevel!: number;

  @Column({ type: 'timestamptz' })
  timestamp!: Date;

  @Column({
    type: 'geometry',
    spatialFeatureType: 'Point',
    srid: 4326,
  })
  geom!: PointGeometry;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'now()' })
  createdAt!: Date;
}

