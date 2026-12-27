import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Match } from '../src/models/Match.js';
import { Ball } from '../src/models/Ball.js';
import { ensureAdminUser } from '../src/services/authService.js';
import { ensureDemoMatch, recordDelivery, getBallsSince } from '../src/services/matchService.js';
import { authorize, protect } from '../src/middleware/auth.js';
import { ApiError } from '../src/utils/ApiError.js';

const TEST_DB = 'mongodb://127.0.0.1:27017/krikbuzz_test_phase2';

before(async () => {
  await connectDB(TEST_DB);
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Match.deleteMany({}), Ball.deleteMany({})]);
  await ensureAdminUser();
  await ensureDemoMatch();
});

after(async () => {
  await disconnectDB();
});

test('GET /api/health returns ok', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok' });
});

test('signup, duplicate email, login, JWT auth and role enforcement', async () => {
  const payload = { name: 'John Fan', email: 'john@example.com', password: 'password123' };
  const signup = await request(app).post('/api/auth/signup').send(payload);
  assert.equal(signup.status, 201);
  assert.ok(signup.body.token);
  assert.equal(signup.body.user.role, 'fan');
  assert.equal(signup.body.user.email, payload.email);
  assert.equal(signup.body.user.password, undefined);

  const duplicate = await request(app).post('/api/auth/signup').send(payload);
  assert.equal(duplicate.status, 409);

  const badSignup = await request(app)
    .post('/api/auth/signup')
    .send({ name: 'A', email: 'not-an-email', password: '123' });
  assert.equal(badSignup.status, 400);

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: payload.email, password: payload.password });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);

  const badLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: payload.email, password: 'wrong-password' });
  assert.equal(badLogin.status, 401);

  const me = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${login.body.token}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.user.name, 'John Fan');

  const noToken = await request(app).get('/api/auth/me');
  assert.equal(noToken.status, 401);

  // Role check must be enforced server-side even for a valid fan JWT.
  const guard = authorize('admin');
  let guardError;
  protect({ headers: { authorization: `Bearer ${login.body.token}` } }, {}, (err) => {
    guardError = err;
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(guardError, undefined);
  const req = { user: { role: 'fan' } };
  guard(req, {}, (err) => {
    guardError = err;
  });
  assert.ok(guardError instanceof ApiError);
  assert.equal(guardError.status, 403);

  const adminLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@krikbuzz.local', password: 'Admin@12345' });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.body.user.role, 'admin');
});

test('GET /api/matches and /api/matches/demo/balls provide seeded demo data', async () => {
  const matches = await request(app).get('/api/matches');
  assert.equal(matches.status, 200);
  assert.equal(matches.body.matches.length, 1);
  assert.equal(matches.body.matches[0].matchId, 'demo');
  assert.equal(matches.body.matches[0].status, 'live');

  const match = await request(app).get('/api/matches/demo');
  assert.equal(match.status, 200);
  assert.equal(match.body.match.currentOver, 0);
  assert.equal(match.body.match.currentSequence, 0);

  const balls = await request(app).get('/api/matches/demo/balls?since=0');
  assert.equal(balls.status, 200);
  assert.deepEqual(balls.body.balls, []);
});

test('score calculation: legal balls only, extras, wickets, run rate and sequences', async () => {
  // Over 0: 4, wide(1), 6, 1, wicket, 0, 1, 2 -> 6 legal balls completes the over.
  const deliveries = [
    { batsmanRuns: 4 },
    { extraType: 'wide', extraRuns: 1 },
    { batsmanRuns: 6 },
    { batsmanRuns: 1 },
    { wicket: true, newBatsman: 'S. Yadav' },
    { batsmanRuns: 0 },
    { batsmanRuns: 1, nextBowler: 'M. Starc' },
    { batsmanRuns: 2 },
  ];

  let lastSeq = 0;
  for (const delivery of deliveries) {
    const result = await recordDelivery('demo', delivery);
    assert.equal(result.seq, lastSeq + 1);
    assert.equal(result.ball.seq, result.seq);
    lastSeq = result.seq;
  }

  const match = await Match.findOne({ matchId: 'demo' });
  // Runs: 4 + 1(wide) + 6 + 1 + 0 + 1 + 2 = 15; extras = 1; wickets = 1
  // First 7 deliveries in over 0 are legal (wide excluded); 8th starts over 1.
  assert.equal(match.runs, 15);
  assert.equal(match.wickets, 1);
  assert.equal(match.currentSequence, 8);
  assert.equal(match.currentOver, 1); // completed first over
  assert.equal(match.scoreboard[0].legalBalls, 7); // wide did NOT count as a legal ball
  assert.equal(match.scoreboard[0].extras, 1);
  assert.equal(match.scoreboard[0].runRate, 12.86); // 15 runs / (7 legal balls / 6)
  assert.equal(match.currentBowler, 'M. Starc');
  assert.equal(match.scoreboard[0].striker.runs, 3); // 1 + 2 after the wicket

  // No-ball does not consume a legal ball but adds runs.
  const nb = await recordDelivery('demo', { extraType: 'noball', batsmanRuns: 2, extraRuns: 1 });
  assert.equal(nb.ball.isLegal, false);
  assert.equal(nb.ball.runs, 3);
  assert.equal(nb.ball.label, 'Nb2');
  const afterNb = await Match.findOne({ matchId: 'demo' });
  assert.equal(afterNb.scoreboard[0].legalBalls, 7);
  assert.equal(afterNb.runs, 18);

  // Sequence-based replay returns ordered, non-duplicate balls after `since`.
  const replay = await getBallsSince('demo', 5);
  assert.deepEqual(
    replay.balls.map((ball) => ball.seq),
    [6, 7, 8, 9]
  );
  const httpReplay = await request(app).get('/api/matches/demo/balls?since=5');
  assert.equal(httpReplay.status, 200);
  assert.deepEqual(
    httpReplay.body.balls.map((ball) => ball.seq),
    [6, 7, 8, 9]
  );
  assert.equal((await Ball.countDocuments({ matchId: 'demo' })), 9);
});
