import bcrypt from 'bcryptjs';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { generateFinalRoster } from '../../src/logic/scheduler.js';
import { resolveDeficit } from '../../src/logic/chaosEngine.js';
import { issueToken, requireAuth } from './auth.js';
import { incidentSchema, loginSchema, rosterSchema, validate, zoneUpdateSchema } from './validation.js';

export const createApp = ({ repository, jwtSecret, clientOrigin, events = { emit: () => {} } }) => {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: clientOrigin, credentials: false }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', async (_request, response, next) => {
    try {
      await repository.ping();
      response.json({ status: 'ok', database: 'connected' });
    } catch (error) {
      next(error);
    }
  });

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many login attempts; try again later' },
  });

  app.post('/api/auth/login', loginLimiter, validate(loginSchema), async (request, response, next) => {
    try {
      const user = await repository.findUserByUsername(request.validatedBody.username);
      const valid = user && await bcrypt.compare(request.validatedBody.password, user.passwordHash);
      if (!valid) return response.status(401).json({ error: 'Invalid credentials' });
      const token = issueToken(user, jwtSecret);
      await repository.addAuditLog({ actorId: user.id, type: 'AUTH_LOGIN', message: 'User authenticated' });
      return response.json({ token, user: { id: user.id, username: user.username, role: user.role } });
    } catch (error) {
      return next(error);
    }
  });

  app.use('/api', requireAuth(jwtSecret));

  app.get('/api/zones', async (_request, response, next) => {
    try {
      response.json({ zones: await repository.getZones() });
    } catch (error) {
      next(error);
    }
  });

  app.patch('/api/zones/:id', validate(zoneUpdateSchema), async (request, response, next) => {
    try {
      const { expectedVersion, ...changes } = request.validatedBody;
      const zone = await repository.updateZone(request.params.id, changes, expectedVersion);
      if (!zone) return response.status(409).json({ error: 'Zone version conflict or zone not found' });
      await repository.addAuditLog({ actorId: request.user.sub, type: 'ZONE_UPDATED', message: `${zone.id} updated`, metadata: changes });
      events.emit('zone:updated', zone);
      return response.json({ zone });
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/officers', async (_request, response, next) => {
    try {
      response.json({ officers: await repository.getOfficers() });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/rosters/generate', validate(rosterSchema), async (request, response, next) => {
    try {
      const [zones, officers] = await Promise.all([repository.getZones(), repository.getOfficers()]);
      const result = generateFinalRoster(officers.length, zones, officers, { days: request.validatedBody.days });
      const runId = await repository.saveRoster(result, request.user.sub);
      await repository.addAuditLog({ actorId: request.user.sub, type: 'ROSTER_GENERATED', message: `Roster run ${runId} generated` });
      events.emit('roster:generated', { runId, finalStandby: result.finalStandby, shortfalls: result.shortfalls.length });
      return response.status(201).json({ runId, ...result });
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/incidents/resolve', validate(incidentSchema), async (request, response, next) => {
    try {
      const [zones, officers] = await Promise.all([repository.getZones(), repository.getOfficers()]);
      const base = generateFinalRoster(officers.length, zones, officers, { days: 1 });
      const target = base.roster.find((entry) => entry.zoneId === request.validatedBody.zoneId && entry.day === 1 && entry.shift === 'Morning');
      if (!target) return response.status(404).json({ error: 'Zone deployment not found' });
      const absent = Math.max(1, Math.ceil(target.officers.length * request.validatedBody.absencePercent / 100));
      const reducedRoster = base.roster.map((entry) => entry === target ? { ...entry, officers: entry.officers.slice(absent) } : entry);
      const result = resolveDeficit(request.validatedBody.zoneId, zones, reducedRoster, base.reserveOfficers);
      await repository.addAuditLog({
        actorId: request.user.sub,
        type: result.success ? 'INCIDENT_RESOLVED' : 'INCIDENT_ESCALATED',
        message: `${absent} absence(s) simulated in ${request.validatedBody.zoneId}; ${result.remainingShortfall} unresolved`,
        metadata: { absencePercent: request.validatedBody.absencePercent, logs: result.logs },
      });
      events.emit('incident:resolved', { zoneId: request.validatedBody.zoneId, success: result.success, remainingShortfall: result.remainingShortfall });
      return response.json({ absent, ...result });
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/audit-logs', async (_request, response, next) => {
    try {
      response.json({ logs: await repository.getAuditLogs() });
    } catch (error) {
      next(error);
    }
  });

  app.use((_request, response) => response.status(404).json({ error: 'Route not found' }));
  app.use((error, _request, response, _next) => {
    console.error(error);
    response.status(500).json({ error: 'Internal server error' });
  });
  return app;
};
