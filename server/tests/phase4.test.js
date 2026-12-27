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
import { ensureDemoMatch } from '../src/services/matchService.js';
import { generateNextBall } from '../src/services/simulationService.js';
import {
  scoreCompletedOver,
  scorePrediction,
  bucketForRuns,
} from '../src/services/predictionService.js';
import { isClearlyAbusive, moderateText } from '../src/ai/moderationService.js';
import { initSocketServer, closeSocketServer } from '../src/sockets/index.js';

const TEST_DB = 'mongodb://127.0.0.1:27017/krikbuzz_test_phase4';
let httpServer;
let baseUrl;
let tokenA;
let tokenB;
let userA;

async function signup(name, email) {
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ name, email, password: 'password123' });
  assert.equal(res.status, 201);
  return res.body;
}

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
  ]);
  await ensureDemoMatch();
  const a = await signup('Alice', 'alice@example.com');
  const b = await signup('Bob', 'bob@example.com');
  tokenA = a.token;
  tokenB = b.token;
  userA = a.user;
});

after(async () => {
  await closeSocketServer();
  await new Promise((resolve) => httpServer.close(resolve));
  await disconnectDB();
});

test('prediction bucket scoring follows 10 / 3 / 0 rules', () => {
  assert.equal(bucketForRuns(0), '0-5');
  assert.equal(bucketForRuns(5), '0-5');
  assert.equal(bucketForRuns(6), '6-10');
  assert.equal(bucketForRuns(10), '6-10');
  assert.equal(bucketForRuns(11), '11+');

  assert.deepEqual(scorePrediction('6-10', '6-10'), { points: 10, status: 'correct' });
  assert.deepEqual(scorePrediction('0-5', '6-10'), { points: 3, status: 'adjacent' });
  assert.deepEqual(scorePrediction('11+', '6-10'), { points: 3, status: 'adjacent' });
  assert.deepEqual(scorePrediction('0-5', '11+'), { points: 0, status: 'wrong' });
});

test('predictions enforce next-over locking, uniqueness and leaderboard ranking', async () => {
  // Over 0 is in progress, so over 1 (nextOver) is open.
  const valid = await request(app)
    .post('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ innings: 1, over: 1, bucket: '6-10' });
  assert.equal(valid.status, 201);

  const duplicate = await request(app)
    .post('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ innings: 1, over: 1, bucket: '11+' });
  assert.equal(duplicate.status, 409);

  const alreadyStarted = await request(app)
    .post('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${tokenB}`)
    .send({ innings: 1, over: 0, bucket: '0-5' });
  assert.equal(alreadyStarted.status, 409);

  const tooFar = await request(app)
    .post('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${tokenB}`)
    .send({ innings: 1, over: 2, bucket: '0-5' });
  assert.equal(tooFar.status, 400);

  const invalidBucket = await request(app)
    .post('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${tokenB}`)
    .send({ innings: 1, over: 1, bucket: '50+' });
  assert.equal(invalidBucket.status, 400);

  const bobPick = await request(app)
    .post('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${tokenB}`)
    .send({ innings: 1, over: 1, bucket: '0-5' });
  assert.equal(bobPick.status, 201);

  // Over 1 finishes with 8 runs -> '6-10': Alice exact (10), Bob adjacent (3).
  const scored = await scoreCompletedOver('demo', { innings: 1, over: 1, runs: 8 });
  assert.equal(scored.scoredCount, 2);
  assert.equal(scored.actualBucket, '6-10');

  const leaderboard = await request(app).get('/api/matches/demo/leaderboard');
  assert.equal(leaderboard.status, 200);
  assert.deepEqual(
    leaderboard.body.leaderboard.map((row) => [row.name, row.points, row.correctPredictions]),
    [
      ['Alice', 10, 1],
      ['Bob', 3, 0],
    ]
  );
  assert.equal(leaderboard.body.leaderboard[0].rank, 1);

  // Locking after the over starts: both users are blocked from changing over 1.
  const late = await request(app)
    .post('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${tokenB}`)
    .send({ innings: 1, over: 1, bucket: '11+' });
  assert.equal(late.status, 409);
});

test('completed over is scored automatically by the simulator', async () => {
  const created = await request(app)
    .post('/api/matches/demo/predictions')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ innings: 1, over: 1, bucket: '6-10' });
  assert.equal(created.status, 201);
  assert.equal((await Prediction.findOne({ over: 1 })).status, 'pending');

  let last;
  for (let i = 0; i < 30; i += 1) {
    last = await generateNextBall('demo', { force: true });
    if (last.completedOver?.over === 1) break;
  }
  assert.equal(last.completedOver?.over, 1, 'over 1 should complete within 30 deliveries');

  const prediction = await Prediction.findOne({ over: 1 });
  const expected = scorePrediction('6-10', bucketForRuns(last.completedOver.runs));
  assert.equal(prediction.status, expected.status);
  assert.equal(prediction.points, expected.points);
});

test('chat persists, broadcasts, sanitizes, rate-limits and moderates', async () => {
  const socket = await connectSocket(baseUrl, {
    path: '/ws',
    transports: ['websocket'],
    query: { matchId: 'demo', since: 0 },
    reconnection: false,
  });
  await new Promise((resolve) => socket.once('connect', resolve));
  const received = [];
  socket.on('chat:message', (msg) => received.push(msg));

  const first = await request(app)
    .post('/api/matches/demo/chat')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ text: '<b>What a fantastic shot!</b>' });
  assert.equal(first.status, 201);
  assert.equal(first.body.message.text, 'What a fantastic shot!');
  assert.equal(first.body.message.userName, userA.name);

  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(received.length, 1);
  assert.equal(received[0].text, 'What a fantastic shot!');

  // Clearly abusive content is blocked with 422, not stored or broadcast.
  const abusive = await request(app)
    .post('/api/matches/demo/chat')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ text: 'You are an idiot, go die' });
  assert.equal(abusive.status, 422);
  assert.equal(await ChatMessage.countDocuments({ matchId: 'demo' }), 1);
  assert.equal(received.length, 1);
  assert.equal(isClearlyAbusive('you are an idiot'), true);
  assert.equal((await moderateText('Great bowling!')).allowed, true);

  // Rate limit: 5 messages per user within 10 seconds.
  for (let i = 0; i < 4; i += 1) {
    const res = await request(app)
      .post('/api/matches/demo/chat')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ text: `Great over ${i}!` });
    assert.equal(res.status, 201);
  }
  const sixth = await request(app)
    .post('/api/matches/demo/chat')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ text: 'One message too many' });
  assert.equal(sixth.status, 429);

  // Different user is unaffected by Alice's rate limit.
  const bob = await request(app)
    .post('/api/matches/demo/chat')
    .set('Authorization', `Bearer ${tokenB}`)
    .send({ text: 'What a catch!' });
  assert.equal(bob.status, 201);

  const history = await request(app).get('/api/matches/demo/chat');
  assert.equal(history.status, 200);
  assert.equal(history.body.messages.length, 6);
  socket.disconnect();
});
