import { neon } from '@neondatabase/serverless';

const connectionString =
  process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.DATABASE_URL_UNPOOLED;

if (!connectionString) {
  console.error('DATABASE_URL is not set');
}

export const sql = neon(connectionString);
