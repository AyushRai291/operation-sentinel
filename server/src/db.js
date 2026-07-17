import pg from 'pg';

const { Pool } = pg;

export const createPool = ({ databaseUrl, databaseSsl }) => new Pool({
  connectionString: databaseUrl,
  ssl: databaseSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});
