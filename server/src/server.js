import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { initSocketServer, closeSocketServer } from './sockets/index.js';
import { ensureAdminUser } from './services/authService.js';
import { ensureDemoFixtures, ensureDemoMatch } from './services/matchService.js';
import { startDemoSimulator, stopDemoSimulator } from './simulators/demoSimulator.js';

let httpServer;

async function start() {
  await connectDB();
  await Promise.all([ensureAdminUser(), ensureDemoMatch()]);
  if (env.nodeEnv === 'development') {
    await ensureDemoFixtures();
  }
  httpServer = http.createServer(app);
  await initSocketServer(httpServer);
  startDemoSimulator();

  httpServer.listen(env.port, () => {
    console.log(`Server listening on port ${env.port}`);
  });
}

async function shutdown() {
  stopDemoSimulator();
  await closeSocketServer();
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown());
process.on('SIGTERM', () => shutdown());

start().catch((error) => {
  console.error('[server] Failed to start:', error.message);
  process.exit(1);
});
