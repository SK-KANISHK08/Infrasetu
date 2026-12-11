import app from './app';
import { env } from './config/env';
import { pool } from './config/db';
import { logger } from './utils/logger.util';

async function startServer() {
  try {
    // Verify PostgreSQL + PostGIS connectivity
    const client = await pool.connect();
    const res = await client.query('SELECT PostGIS_Version() AS version;');
    client.release();

    logger.info(`PostgreSQL + PostGIS connected (PostGIS v${res.rows[0]?.version})`);

    app.listen(env.PORT, () => {
      logger.info(`🚀 InfraSetu Backend Server running on http://localhost:${env.PORT}`);
      logger.info(`   Health Check: http://localhost:${env.PORT}/api/health`);
    });
  } catch (err) {
    logger.error('Failed to connect to PostgreSQL + PostGIS on startup', err);
    process.exit(1);
  }
}

startServer();
