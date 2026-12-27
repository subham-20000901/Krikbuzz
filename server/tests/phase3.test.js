import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import { io as connectSocket } from 'socket.io-client';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Match } from '../src/models/Match.js';
import { Ball } from '../src/models/Ball.js';
import { ensureAdminUser } from '../src/services/authService.js';
import { ensureDemoMatch } from '../src/services/matchService.js';
import { generateNextBall, tickDemoMatch } from '../src/services/simulationService.js';
import {
  startDemoSimulator,
  stopDemoSimulator,
} from '../src/simulators/demoSimulator.js';
import { initSocketServer, closeSocketServer } from '../src/sockets/index.js';

const TEST_DB = 'mongodb://127.0.0.1:27017/krikbuzz_test_phase3';
let httpServer;
let baseUrl;
let adminToken;
let fanToken;

/** Connects and resolves after initial replay and match-room subscription. */
function openClient(since = 0, onBall = null) {
  return new Promise((resolve, reject) => {
    const socket = connectSocket(baseUrl, {
      path: '/ws',
      transports: ['websocket'],
      query: { matchId: 'demo', since },
      reconnection: false,
    });
    if (onBall) socket.on('ball', onBall);
    socket.on('sync:match', (match) => {
      socket.lastSync = match;
      resolve(socket);
    });
    socket.once('connect_error', reject);
  });
}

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
  const fan = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Watcher', email: 'watcher@example.com', password: 'password123' });
  fanToken = fan.body.token;
});

after(async () => {
  stopDemoSimulator();
  await closeSocketServer();
  await new Promise((resolve) => httpServer.close(resolve));
  await disconnectDB();
});

test('admin-only simulation endpoint blocks fans and unauthenticated users', async () => {
  const anonymous = await request(app).post('/api/matches/demo/simulate').send({ action: 'step' });
  assert.equal(anonymous.status, 401);

  const fan = await request(app)
    .post('/api/matches/demo/simulate')
    .set('Authorization', `Bearer ${fanToken}`)
    .send({ action: 'step' });
  assert.equal(fan.status, 403);

  const admin = await request(app)
    .post('/api/matches/demo/simulate')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ action: 'step', count: 2 });
  assert.equal(admin.status, 200);
  assert.equal(admin.body.generated, 2);
  assert.equal(admin.body.seq, 2);
  assert.equal(await Ball.countDocuments({ matchId: 'demo' }), 2);
});

test('every ball is broadcast with increasing seq and correct envelope', async () => {
  const received = [];
  const socket = await openClient(0, (payload) => received.push(payload));

  await generateNextBall('demo');
  await generateNextBall('demo');
  await new Promise((resolve) => setTimeout(resolve, 150));

  assert.equal(received.length, 2);
  assert.deepEqual(
    received.map((m) => m.seq),
    [1, 2]
  );
  for (const message of received) {
    assert.equal(message.type, 'ball');
    assert.equal(message.matchId, 'demo');
    assert.ok(message.ball);
    assert.equal(message.ball.seq, message.seq);
    assert.ok(message.scoreboard);
  }
  socket.disconnect();
});

test('reconnect replays missed balls in order without duplicates', async () => {
  const firstReceived = [];
  const first = await openClient(0, (m) => firstReceived.push(m.seq));
  await generateNextBall('demo');
  await generateNextBall('demo');
  await generateNextBall('demo');
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.deepEqual(firstReceived, [1, 2, 3]);
  first.disconnect();

  // Three balls happen while the client is offline.
  await generateNextBall('demo');
  await generateNextBall('demo');
  await generateNextBall('demo');

  // Reconnect with last received sequence number as `since` query param.
  const replayed = [];
  const reconnected = await openClient(3, (m) => replayed.push(m));
  const sync = reconnected.lastSync;

  assert.deepEqual(
    replayed.map((m) => m.seq),
    [4, 5, 6]
  );
  assert.equal(sync.currentSequence, 6);
  assert.equal(sync.runs, (await Match.findOne({ matchId: 'demo' })).runs);

  // Also verify explicit subscribe replay with an ack.
  const ack = await new Promise((resolve) =>
    reconnected.emit('subscribe', { matchId: 'demo', since: 5 }, resolve)
  );
  assert.equal(ack.ok, true);
  assert.equal(ack.replayed, 1);
  assert.equal(ack.since, 6);
  reconnected.disconnect();
});

test('50 simultaneous clients all receive a delivery within one second', async () => {
  const sockets = [];
  const receivedCounts = new Array(50).fill(0);
  let resolveAll;
  const allReceived = new Promise((resolve) => {
    resolveAll = resolve;
  });

  // Every socket has completed replay and joined the room before the clock starts.
  await Promise.all(
    Array.from({ length: 50 }, (_, index) =>
      openClient(0, (m) => {
        if (m.seq === 1 && receivedCounts[index] === 0) {
          receivedCounts[index] += 1;
          if (receivedCounts.every((count) => count === 1)) resolveAll();
        }
      }).then((socket) => sockets.push(socket))
    )
  );

  const start = Date.now();
  await generateNextBall('demo');
  await Promise.race([
    allReceived,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Clients missed broadcast')), 1000)),
  ]);
  const latencyMs = Date.now() - start;
  assert.ok(latencyMs < 1000, `50-client broadcast took ${latencyMs}ms`);
  sockets.forEach((socket) => socket.disconnect());
});

test('demo simulator is a singleton and lease prevents duplicate generation', async () => {
  const a = startDemoSimulator();
  const b = startDemoSimulator();
  assert.equal(a, b);
  stopDemoSimulator();
  // Wait for the immediate startup tick to finish and clear its lease.
  await new Promise((resolve) => setTimeout(resolve, 150));
  await Match.updateOne(
    { matchId: 'demo' },
    { $set: { simulatorLeaseOwner: null, simulatorLeaseExpiresAt: null } }
  );

  // Instance A acquires the lease and generates a ball; instance B cannot duplicate it.
  const beforeCount = await Ball.countDocuments({ matchId: 'demo' });
  const tickedA = await tickDemoMatch('instance-A');
  assert.equal(tickedA, true);
  const tickedB = await tickDemoMatch('instance-B');
  assert.equal(tickedB, false);
  assert.equal(await Ball.countDocuments({ matchId: 'demo' }), beforeCount + 1);
});
