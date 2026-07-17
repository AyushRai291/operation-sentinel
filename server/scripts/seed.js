import bcrypt from 'bcryptjs';
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Pool } = pg;
const databaseUrl = process.env.DATABASE_URL;
const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;
if (!databaseUrl || !username || !password || password.length < 12) {
  throw new Error('DATABASE_URL, ADMIN_USERNAME and ADMIN_PASSWORD (12+ chars) are required');
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

try {
  const schemaUrl = new URL('../db/schema.sql', import.meta.url);
  await pool.query(await readFile(fileURLToPath(schemaUrl), 'utf8'));
  const passwordHash = await bcrypt.hash(password, 12);
  await pool.query(
    `INSERT INTO users (username, password_hash, role) VALUES ($1, $2, 'admin')
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [username, passwordHash],
  );
  const zones = [
    ['Z-01', 'Bistupur Compound', 4, 2, 22.792, 86.184],
    ['Z-02', 'Sakchi Market', 9, 8, 22.803, 86.2],
    ['Z-03', 'Mango Bridge', 6, 5, 22.82, 86.21],
  ];
  for (const zone of zones) {
    await pool.query(
      `INSERT INTO zones (id, name, size_s, density_d, lat, lng) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, size_s = EXCLUDED.size_s,
       density_d = EXCLUDED.density_d, lat = EXCLUDED.lat, lng = EXCLUDED.lng`,
      zone,
    );
  }
  for (const [from, to] of [['Z-01', 'Z-02'], ['Z-02', 'Z-01'], ['Z-02', 'Z-03'], ['Z-03', 'Z-02']]) {
    await pool.query(
      'INSERT INTO zone_edges (from_zone_id, to_zone_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [from, to],
    );
  }
  const officers = [
    ...Array.from({ length: 15 }, (_, index) => [`MGR-${index + 1}`, `Inspector ${index + 1}`, 'Inspector']),
    ...Array.from({ length: 85 }, (_, index) => [`FLD-${index + 1}`, `Field Officer ${index + 1}`, index % 4 === 0 ? 'SI' : 'Constable']),
  ];
  for (const officer of officers) {
    await pool.query(
      `INSERT INTO officers (officer_id, name, rank) VALUES ($1, $2, $3)
       ON CONFLICT (officer_id) DO UPDATE SET name = EXCLUDED.name, rank = EXCLUDED.rank, active = true`,
      officer,
    );
  }
  console.log(`Database initialized; admin user '${username}' is ready.`);
} finally {
  await pool.end();
}
