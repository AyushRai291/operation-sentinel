export class PostgresRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async ping() {
    await this.pool.query('SELECT 1');
    return true;
  }

  async findUserByUsername(username) {
    const { rows } = await this.pool.query(
      'SELECT id, username, password_hash AS "passwordHash", role FROM users WHERE lower(username) = lower($1)',
      [username],
    );
    return rows[0] || null;
  }

  async getZones() {
    const { rows } = await this.pool.query(`
      SELECT z.id, z.name, z.size_s, z.density_d, z.lat, z.lng, z.version,
        COALESCE(array_agg(e.to_zone_id) FILTER (WHERE e.to_zone_id IS NOT NULL), '{}') AS adjacencies
      FROM zones z LEFT JOIN zone_edges e ON e.from_zone_id = z.id
      GROUP BY z.id ORDER BY z.id
    `);
    return rows;
  }

  async getOfficers() {
    const { rows } = await this.pool.query(`
      SELECT officer_id, name, rank, fatigue_score
      FROM officers WHERE active = true ORDER BY officer_id
    `);
    return rows.map((row) => ({ ...row, fatigue_score: Number(row.fatigue_score) }));
  }

  async updateZone(id, changes, expectedVersion) {
    const fields = [];
    const values = [];
    for (const key of ['size_s', 'density_d']) {
      if (changes[key] !== undefined) {
        values.push(changes[key]);
        fields.push(`${key} = $${values.length}`);
      }
    }
    values.push(id, expectedVersion);
    const { rows } = await this.pool.query(
      `UPDATE zones SET ${fields.join(', ')}, version = version + 1, updated_at = now()
       WHERE id = $${values.length - 1} AND version = $${values.length}
       RETURNING *`,
      values,
    );
    return rows[0] || null;
  }

  async saveRoster(result, actorId) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        'INSERT INTO roster_runs (created_by, standby_count, shortfall_count) VALUES ($1, $2, $3) RETURNING id',
        [actorId, result.finalStandby, result.shortfalls.reduce((sum, item) => sum + item.missing, 0)],
      );
      const runId = rows[0].id;
      for (const entry of result.roster) {
        for (const officer of entry.officers) {
          await client.query(
            `INSERT INTO roster_assignments (run_id, zone_id, officer_id, day, shift, required_units)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [runId, entry.zoneId, officer.officer_id, entry.day, entry.shift, entry.requiredUnits],
          );
        }
      }
      await client.query('COMMIT');
      return runId;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async addAuditLog({ actorId, type, message, metadata = {} }) {
    await this.pool.query(
      'INSERT INTO audit_logs (actor_id, type, message, metadata) VALUES ($1, $2, $3, $4)',
      [actorId, type, message, metadata],
    );
  }

  async getAuditLogs(limit = 100) {
    const { rows } = await this.pool.query(
      'SELECT id, actor_id AS "actorId", type, message, metadata, created_at AS "createdAt" FROM audit_logs ORDER BY created_at DESC LIMIT $1',
      [limit],
    );
    return rows;
  }
}
