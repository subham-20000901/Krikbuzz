import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import { io as connectSocket } from 'socket.io-client';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Match } from '../src/models/Match.js';
import { Ball } from '../src/models/Ball.js';
import { ensureAdminUser } from '../src/services/authService.js';
import { ensureDemoMatch } from '../src/services/matchService.js';
import { startDemoSimulator, stopDemoSimulator } from '../src/simulators/demoSimulator.js';
import { initSocketServer, closeSocketServer } from '../src/sockets/index.js';
import { formatOvers } from '../src/services/cricketService.js';

const TEST_DB = 'mongodb://127.0.0.1:27017/krikbuzz_test_commentary_flow';
let httpServer;
let baseUrl;
let adminToken;

function openClient(since = 0) {
  return new Promise((resolve, reject) => {
    const socket = connectSocket(baseUrl, {
      path: '/ws',
      transports: ['websocket'],
      query: { matchId: 'demo', since },
      reconnection: false,
    });
    socket.events = [];
    socket.config = null;
    socket.on('sync:config', (config) => {
      socket.config = config;
    });
    socket.on('ball', (payload) => socket.events.push(payload));
    socket.once('sync:match', () => resolve(socket));
    socket.once('connect_error', reject);
  });
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

before(async () => {
  await connectDB(TEST_DB);
  httpServer = http.createServer(app);
  await initSocketServer(httpServer);
  await new Promise((resolve) => httpServer.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
});

beforeEach(async () => {
  stopDemoSimulator();
  await Promise.all([User.deleteMany({}), Match.deleteMany({}), Ball.deleteMany({})]);
  await ensureAdminUser();
  await ensureDemoMatch();
  const admin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@krikbuzz.local', password: 'Admin@12345' });
  adminToken = admin.body.token;
});

after(async () => {
  stopDemoSimulator();
  await closeSocketServer();
  await new Promise((resolve) => httpServer.close(resolve));
  await disconnectDB();
});

test('Socket.IO announces the configurable 8000ms commentary display delay', async () => {
  const socket = await openClient(0);
  assert.deepEqual(socket.config, {
    commentaryDisplayMs: env.commentaryDisplayMs,
    simulatorIntervalMs: env.simulatorIntervalMs,
  });
  assert.equal(socket.config.commentaryDisplayMs, 8000);
  socket.disconnect();
});

test('live burst and replay carry ordered, duplicate-free balls with exact score context', async () => {
  const socket = await openClient(0);

  // Admin step generates several deliveries back-to-back (faster than display).
  const step = await request(app)
    .post('/api/matches/demo/simulate')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ action: 'step', count: 6 });
  assert.equal(step.status, 200);
  assert.equal(step.body.generated, 6);
  await wait(150);

  assert.deepEqual(socket.events.map((e) => e.seq), [1, 2, 3, 4, 5, 6]);
  for (const event of socket.events) {
    const { ball } = event;
    assert.equal(ball.seq, event.seq);
    assert.ok(ball.commentary.length > 0);
    assert.equal(event.scoreboard.currentSequence, event.seq);

    const activeInnings = event.scoreboard.scoreboard.at(-1);
    assert.equal(ball.teamRuns, activeInnings.runs);
    assert.equal(ball.teamWickets, activeInnings.wickets);
    assert.equal(ball.teamOvers, formatOvers(activeInnings.legalBalls));
    assert.equal(ball.battingTeam, activeInnings.battingTeam);
  }
  socket.disconnect();

  // A reconnecting client replaying from seq 2 sees the same ordered balls.
  const replay = await openClient(2);
  assert.deepEqual(replay.events.map((e) => e.seq), [3, 4, 5, 6]);
  const stored = await Ball.find({ matchId: 'demo' }).sort({ seq: 1 }).lean();
  for (const ball of stored) {
    assert.ok(ball.teamOvers);
    assert.equal(typeof ball.teamRuns, 'number');
  }
  replay.disconnect();
});

test('demo simulator does not emit a second ball before the 8s interval elapses', async () => {
  const socket = await openClient(0);
  startDemoSimulator();
  await wait(400);
  assert.equal(socket.events.length, 1); // immediate boot tick only
  assert.equal(socket.config.simulatorIntervalMs, 8000);
  stopDemoSimulator();
  socket.disconnect();
});
