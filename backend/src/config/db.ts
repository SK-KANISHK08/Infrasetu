import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { env } from './env';
import * as schema from '../db/schema';

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

export const db = drizzle(pool, { schema });

export async function verifyDatabaseConnection(): Promise<void> {
  const client = await pool.connect();
  try {
    const res = await client.query('SELECT PostGIS_Version() AS postgis_version;');
    console.log(`✅ PostgreSQL connected | PostGIS v${res.rows[0].postgis_version}`);
  } catch (error) {
    console.error('❌ Database / PostGIS verification failed. Ensure PostGIS extension is enabled in infrasetu_db.');
    throw error;
  } finally {
    client.release();
  }
}