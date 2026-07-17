import { createServer } from 'node:http';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createPool } from './db.js';
import { PostgresRepository } from './repositories/postgresRepository.js';

const config = loadConfig();
const pool = createPool(config);
const repository = new PostgresRepository(pool);
const httpServer = createServer();
const io = new Server(httpServer, { cors: { origin: config.clientOrigin } });
io.use((socket, next) => {
  try {
    socket.user = jwt.verify(socket.handshake.auth?.token, config.jwtSecret, { issuer: 'operation-sentinel' });
    next();
  } catch {
    next(new Error('Authentication required'));
  }
});
const app = createApp({ repository, jwtSecret: config.jwtSecret, clientOrigin: config.clientOrigin, events: io });
httpServer.on('request', app);

httpServer.listen(config.port, () => {
  console.log(`Operation Sentinel API listening on port ${config.port}`);
});

const shutdown = async () => {
  io.close();
  await pool.end();
  httpServer.close(() => process.exit(0));
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
