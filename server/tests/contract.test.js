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
import { Prediction } from '../src/models/Prediction.js';
import { ChatMessage } from '../src/models/ChatMessage.js';
import { AICommentary } from '../src/models/AICommentary.js';
import { ensureAdminUser } from '../src/services/authService.js';
import { ensureDemoFixtures, ensureDemoMatch } from '../src/services/matchService.js';
import { scoreCompletedOver } from '../src/services/predictionService.js';
import { initSocketServer, closeSocketServer } from '../src/sockets/index.js';

const TEST_DB = 'mongodb://127.0.0.1:27017/krikbuzz_test_contract';
let httpServer;
let baseUrl;
let fanToken;
let adminToken;

before(async () => {
  await connectDB(TEST_DB);
  httpServer = http.createServer(app);
  await initSocketServer(httpServer);
  await new Promise((resolve) => httpServer.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Match.deleteMany({}),
    Ball.deleteMany({}),
    Prediction.deleteMany({}),
    ChatMessage.deleteMany({}),
    AICommentary.deleteMany({}),
  ]);
  await ensureAdminUser();
  await ensureDemoMatch();

  const fan = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Alice', email: 'alice@example.com', password: 'password123' });
  fanToken = fan.body.token;
  const admin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@krikbuzz.local', password: 'Admin@12345' });
  adminToken = admin.body.token;
});

after(async () => {
  await closeSocketServer();
  await new Promise((resolve) => httpServer.close(resolve));
  await disconnectDB();
});

test('health, not-found and validation error shapes', async () => {
  const health = await request(app).get('/api/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.body, { status: 'ok' });

  const missing = await request(app).get('/api/no-such-route');
  assert.equal(missing.status, 404);
  assert.ok(missing.body.error);

  const badMatch = await request(app).get('/api/matches/../evil');
  assert.ok([400, 404].includes(badMatch.status));
});

test('demo fixtures are upcoming, labeled and idempotently seeded', async () => {
  const now = new Date('2026-12-26T12:00:00.000Z');
  await ensureDemoFixtures(now);
  await ensureDemoFixtures(now);

  const fixtures = await Match.find({ demoFixture: true }).lean();
  assert.equal(fixtures.length, 4);
  assert.ok(fixtures.every((match) => match.status === 'upcoming'));
  assert.ok(fixtures.every((match) => match.series === 'Krikbuzz Demo League'));
  assert.ok(fixtures.every((match) => match.scheduledAt > now));
});

test('auth endpoints and server-side admin role checks', async () => {
  const me = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${fanToken}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.user.role, 'fan');

  const unauth = await request(app).post('/api/matches/demo/simulate').send({ action: 'step' });
  assert.equal(unauth.status, 401);

  const forbidden = await request(app)
    .post('/api/matches/demo/simulate')
    .set('Authorization', `Bearer ${fanToken}`)
    .send({ action: 'step' });
  assert.equal(forbidden.status, 403);

  const statusForbidden = await request(app)
    .get('/api/matches/demo/simulator-status')
    .set('Authorization', `Bearer ${fanToken}`);
  assert.equal(statusForbidden.status, 403);

  const status = await request(app)
    .get('/api/matches/demo/simulator-status')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(status.status, 200);
  assert.equal(status.body.matchId, 'demo');
});

test('admin simulation, matches and sequence-based ball replay', async () => {
  const step = await request(app)
    .post('/api/matches/demo/simulate')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ action: 'step', count: 3 });
  assert.equal(step.status, 200);
  assert.equal(step.body.generated, 3);
  assert.equal(step.body.seq, 3);

  const matches = await request(app).get('/api/matches');
  assert.equal(matches.status, 200);
  assert.equal(matches.body.matches[0].matchId, 'demo');
  assert.equal(matches.body.matches[0].currentSequence, 3);

  const match = await request(app).get('/api/matches/demo');
  assert.equal(match.status, 200);
  assert.equal(match.body.match.currentSequence, 3);
  assert.ok(match.body.match.scoreboard.length >= 1);

  const allBalls = await request(app).get('/api/matches/demo/balls?since=0');
  assert.equal(allBalls.status, 200);
  assert.deepEqual(allBalls.body.balls.map((b) => b.seq), [1, 2, 3]);
  assert.ok(allBalls.body.balls.every((b) => typeof b.commentary === 'string'));

  const sinceOne = await request(app).get('/api/matches/demo/balls?since=1');
  assert.deepEqual(sinceOne.body.balls.map((b) => b.seq), [2, 3]);

  const reset = await request(app)
    .post('/api/matches/demo/simulate')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ action: 'reset' });
  assert.equal(reset.status, 200);
  // Reset clears the scoreboard but deliberately preserves monotonic seq history.
  assert.equal(reset.body.match.runs, 0);
  assert.equal(reset.body.match.currentSequence, 3);
  assert.equal((await Ball.countDocuments({ matchId: 'demo' })), 3);
});

test('prediction and leaderboard endpoints use server-only scoring', async () => {
  const fanB = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'Bob', email: 'bob@example.com', password: 'password123' });
  const bobToken = fanB.body.token;

  // Attempt to inject points from the client — must be ignored.
  const alice = await request(app)
    .post('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${fanToken}`)
    .send({ innings: 1, over: 1, bucket: '6-10', points: 999, status: 'correct' });
  assert.equal(alice.status, 201);
  assert.equal(alice.body.prediction.points, 0);
  assert.equal(alice.body.prediction.status, 'pending');

  const bob = await request(app)
    .post('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${bobToken}`)
    .send({ innings: 1, over: 1, bucket: '0-5' });
  assert.equal(bob.status, 201);

  const duplicate = await request(app)
    .post('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${fanToken}`)
    .send({ innings: 1, over: 1, bucket: '11+' });
  assert.equal(duplicate.status, 409);

  const my = await request(app)
    .get('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${fanToken}`);
  assert.equal(my.status, 200);
  assert.equal(my.body.nextOver, 1);
  assert.equal(my.body.predictions.length, 1);

  const scored = await scoreCompletedOver('demo', { innings: 1, over: 1, runs: 8 });
  assert.equal(scored.scoredCount, 2);

  const leaderboard = await request(app).get('/api/matches/demo/leaderboard');
  assert.equal(leaderboard.status, 200);
  assert.deepEqual(
    leaderboard.body.leaderboard.map((row) => [row.name, row.points, row.rank]),
    [
      ['Alice', 10, 1],
      ['Bob', 3, 2],
    ]
  );
});

test('chat moderation, persistence, history and per-user rate limit', async () => {
  const unauth = await request(app)
    .post('/api/matches/demo/chat')
    .send({ text: 'Hello!' });
  assert.equal(unauth.status, 401);

  const blocked = await request(app)
    .post('/api/matches/demo/chat')
    .set('Authorization', `Bearer ${fanToken}`)
    .send({ text: 'You are an idiot' });
  assert.equal(blocked.status, 422);
  assert.equal(await ChatMessage.countDocuments({ matchId: 'demo' }), 0);

  for (let i = 0; i < 5; i += 1) {
    const res = await request(app)
      .post('/api/matches/demo/chat')
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ text: `<i>Go team ${i}!</i>` });
    assert.equal(res.status, 201);
    assert.equal(res.body.message.text, `Go team ${i}!`);
  }
  const limited = await request(app)
    .post('/api/matches/demo/chat')
    .set('Authorization', `Bearer ${fanToken}`)
    .send({ text: 'One more' });
  assert.equal(limited.status, 429);

  const history = await request(app).get('/api/matches/demo/chat');
  assert.equal(history.status, 200);
  assert.equal(history.body.messages.length, 5);
});

test('Ask the Match answers strictly from stored data', async () => {
  await request(app)
    .post('/api/matches/demo/simulate')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ action: 'step', count: 3 });

  const ask = await request(app)
    .post('/api/matches/demo/ask')
    .send({ question: 'What is the current run rate?' });
  assert.equal(ask.status, 200);
  assert.match(ask.body.answer, /current run rate is \d+(\.\d+)? runs per over/);
  assert.ok(['ai', 'fallback'].includes(ask.body.source));

  const unavailable = await request(app)
    .post('/api/matches/demo/ask')
    .send({ question: 'Who won the toss?' });
  assert.equal(unavailable.status, 200);
  assert.equal(unavailable.body.answer, 'That information is unavailable in the stored match data.');

  const invalid = await request(app).post('/api/matches/demo/ask').send({ question: 'x' });
  assert.equal(invalid.status, 400);
});

test('Socket.IO replay and live delivery envelope on /ws', async () => {
  await request(app)
    .post('/api/matches/demo/simulate')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ action: 'step', count: 2 });

  const events = [];
  let sync;
  const socket = await new Promise((resolve, reject) => {
    const client = connectSocket(baseUrl, {
      path: '/ws',
      transports: ['websocket'],
      query: { matchId: 'demo', since: 1 },
      reconnection: false,
    });
    client.on('ball', (event) => events.push(event));
    client.on('sync:match', (match) => {
      sync = match;
      resolve(client);
    });
    client.on('connect_error', reject);
  });

  assert.equal(sync.currentSequence, 2);
  assert.deepEqual(events.map((e) => e.seq), [2]);
  assert.equal(events[0].type, 'ball');
  assert.equal(events[0].matchId, 'demo');
  assert.equal(events[0].ball.seq, 2);
  // Replayed balls are followed by sync:match for exact scoreboard reconciliation.
  assert.equal(typeof sync.runs, 'number');
  assert.equal(sync.currentSequence, 2);

  await request(app)
    .post('/api/matches/demo/simulate')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ action: 'step', count: 1 });
  await new Promise((resolve) => setTimeout(resolve, 150));

  assert.deepEqual(events.map((e) => e.seq), [2, 3]);
  assert.ok(events[1].scoreboard);
  assert.equal(events[1].scoreboard.currentSequence, 3);
  socket.disconnect();
});
