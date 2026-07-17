import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

class MemoryRepository {
  constructor(passwordHash) {
    this.passwordHash = passwordHash;
    this.logs = [];
    this.saved = [];
    this.zones = [
      { id: 'Z-01', name: 'Alpha', size_s: 3, density_d: 2, version: 1, adjacencies: ['Z-02'] },
      { id: 'Z-02', name: 'Bravo', size_s: 8, density_d: 8, version: 1, adjacencies: ['Z-01'] },
    ];
    this.officers = [
      ...Array.from({ length: 4 }, (_, index) => ({ officer_id: `I-${index}`, name: `Inspector ${index}`, rank: 'Inspector', fatigue_score: 0 })),
      ...Array.from({ length: 16 }, (_, index) => ({ officer_id: `C-${index}`, name: `Constable ${index}`, rank: 'Constable', fatigue_score: 0 })),
    ];
  }

  async ping() { return true; }
  async findUserByUsername(username) {
    return username.toLowerCase() === 'admin' ? { id: 'user-1', username: 'admin', role: 'admin', passwordHash: this.passwordHash } : null;
  }
  async getZones() { return structuredClone(this.zones); }
  async getOfficers() { return structuredClone(this.officers); }
  async updateZone(id, changes, expectedVersion) {
    const zone = this.zones.find((item) => item.id === id && item.version === expectedVersion);
    if (!zone) return null;
    Object.assign(zone, changes, { version: zone.version + 1 });
    return structuredClone(zone);
  }
  async saveRoster(result) { this.saved.push(result); return 'run-1'; }
  async addAuditLog(log) { this.logs.push(log); }
  async getAuditLogs() { return this.logs; }
}

describe('Operation Sentinel API', () => {
  let repository;
  let app;
  let token;

  beforeEach(async () => {
    repository = new MemoryRepository(await bcrypt.hash('correct-password', 4));
    app = createApp({ repository, jwtSecret: 'test-secret-that-is-long-enough', clientOrigin: 'http://localhost:5173' });
    const login = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'correct-password' });
    token = login.body.token;
  });

  it('reports database health', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body.database).toBe('connected');
  });

  it('rejects protected requests without a token', async () => {
    expect((await request(app).get('/api/zones')).status).toBe(401);
  });

  it('rate-limits repeated login attempts', async () => {
    let response;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      response = await request(app).post('/api/auth/login').send({ username: 'admin', password: 'wrong-password' });
    }
    expect(response.status).toBe(429);
  });

  it('validates payloads and enforces optimistic zone versions', async () => {
    const first = await request(app)
      .patch('/api/zones/Z-01')
      .set('Authorization', `Bearer ${token}`)
      .send({ density_d: 7, expectedVersion: 1 });
    expect(first.status).toBe(200);
    expect(first.body.zone.version).toBe(2);

    const stale = await request(app)
      .patch('/api/zones/Z-01')
      .set('Authorization', `Bearer ${token}`)
      .send({ density_d: 9, expectedVersion: 1 });
    expect(stale.status).toBe(409);
  });

  it('generates and persists a server-owned roster', async () => {
    const response = await request(app)
      .post('/api/rosters/generate')
      .set('Authorization', `Bearer ${token}`)
      .send({ days: 2 });
    expect(response.status).toBe(201);
    expect(response.body.runId).toBe('run-1');
    expect(response.body.roster).toHaveLength(12);
    expect(repository.saved).toHaveLength(1);
  });

  it('resolves a simulated absence using the server-owned engine', async () => {
    const response = await request(app)
      .post('/api/incidents/resolve')
      .set('Authorization', `Bearer ${token}`)
      .send({ zoneId: 'Z-02', absencePercent: 25 });
    expect(response.status).toBe(200);
    expect(response.body.absent).toBeGreaterThan(0);
    expect(response.body.logs.length).toBeGreaterThan(0);
  });
});
