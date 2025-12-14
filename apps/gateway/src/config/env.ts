import * as dotenv from 'dotenv';

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  apiPort: Number(process.env.API_PORT || process.env.PORT || 3001),

  kafka: {
    clientId: process.env.KAFKA_CLIENT_ID || 'geosense-client',
    groupId: process.env.KAFKA_GROUP_ID || 'geosense-group',
    brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
  },

  db: {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: Number(process.env.POSTGRES_PORT || 5432),
    database: process.env.POSTGRES_DB || 'geosense',
    user: process.env.POSTGRES_USER || 'geosense_user',
    password: process.env.POSTGRES_PASSWORD || 'geosense_password',
  },
};

