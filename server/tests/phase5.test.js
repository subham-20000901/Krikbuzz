import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import {
  env,
  resolveCommentaryDisplayMs,
  resolveSimulatorIntervalMs,
} from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Match } from '../src/models/Match.js';
import { Ball } from '../src/models/Ball.js';
import { AICommentary } from '../src/models/AICommentary.js';
import { ensureDemoMatch, recordDelivery } from '../src/services/matchService.js';
import { fallbackCommentary } from '../src/services/cricketService.js';
import {
  buildCommentaryPrompt,
  enrichBallCommentary,
  scheduleCommentaryEnrichment,
} from '../src/ai/commentaryService.js';
import { askMatch, getStoredMatchFacts } from '../src/ai/askService.js';
import { moderateText } from '../src/ai/moderationService.js';
import { isAIAvailable } from '../src/ai/provider.js';

const TEST_DB = 'mongodb://127.0.0.1:27017/krikbuzz_test_phase5';
const GEMINI_ENDPOINT = /^https:\/\/generativelanguage\.googleapis\.com\/v1beta\/models\/[^/]+:generateContent\?key=/;

function geminiResponse(text) {
  return new Response(
    JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}

async function waitFor(condition, timeoutMs = 2000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  assert.fail('Timed out waiting for background commentary enrichment');
}

before(async () => {
  await connectDB(TEST_DB);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Match.deleteMany({}),
    Ball.deleteMany({}),
    AICommentary.deleteMany({}),
  ]);
  await ensureDemoMatch();
});

after(async () => {
  await disconnectDB();
});

test('application works with no AI keys and provides grounded fallback commentary', async () => {
  assert.equal(isAIAvailable(), false);

  assert.equal(
    fallbackCommentary({ batsmanRuns: 6, extras: 0, extraType: 'none', wicket: false }),
    "That's a massive hit! The batter sends it over the boundary for six."
  );
  assert.equal(
    fallbackCommentary({ batsmanRuns: 0, extras: 0, extraType: 'none', wicket: true }),
    'Big breakthrough! The batter has been dismissed.'
  );
  assert.match(
    fallbackCommentary({ batsmanRuns: 0, extras: 1, extraType: 'wide', wicket: false }),
    /wide/i
  );

  const result = await recordDelivery('demo', { batsmanRuns: 4 });
  assert.ok(result.ball.commentary.includes('Four runs'));
  assert.equal(await enrichBallCommentary(result.ball, result.match), null);
  assert.equal(await AICommentary.countDocuments(), 0);

  const { system, prompt } = buildCommentaryPrompt(result.ball, result.match);
  assert.match(system, /Never invent/);
  assert.ok(prompt.includes('"runs":4'));
  assert.ok(prompt.includes(result.ball.batsman));
});

test('Ask the Match refuses to invent statistics when no data exists', async () => {
  const ans = await askMatch('demo', 'Who is the top scorer?');
  assert.match(ans.answer, /unavailable|no deliveries/i);
  assert.equal(ans.source, 'fallback');

  const viaApi = await request(app).post('/api/matches/demo/ask').send({ question: 'What is the current run rate?' });
  assert.equal(viaApi.status, 200);
  assert.match(viaApi.body.answer, /unavailable|no deliveries/i);

  const invalid = await request(app).post('/api/matches/demo/ask').send({ question: 'x' });
  assert.equal(invalid.status, 400);
});

test('Ask the Match answers sample questions strictly from stored MongoDB data', async () => {
  await recordDelivery('demo', { batsmanRuns: 6 });
  await recordDelivery('demo', { batsmanRuns: 1 });
  await recordDelivery('demo', { extraType: 'wide', extraRuns: 1 });
  await recordDelivery('demo', { wicket: true, newBatsman: 'S. Yadav' });
  await recordDelivery('demo', { batsmanRuns: 0 });
  await recordDelivery('demo', { batsmanRuns: 2 });

  const facts = await getStoredMatchFacts('demo');
  assert.equal(facts.runs, 10); // 6 + 1 + 1(wide) + 2
  assert.equal(facts.wickets, 1);
  assert.equal(facts.legalBalls, 5);

  const topScorer = await askMatch('demo', 'Who is the top scorer?');
  assert.ok(topScorer.answer.includes('R. Sharma') || topScorer.answer.includes('S. Yadav'));
  assert.ok(!/\b42\b/.test(topScorer.answer));

  const striker = await askMatch('demo', 'How many runs has the current batsman scored?');
  assert.match(striker.answer, /on strike with \d+ run/);

  const wickets = await askMatch('demo', 'How many wickets have fallen?');
  assert.ok(wickets.answer.includes('1 wicket'));

  const runRate = await askMatch('demo', 'What is the current run rate?');
  assert.ok(runRate.answer.includes(String(facts.runRate)));

  const remaining = await askMatch('demo', 'How many overs are remaining?');
  assert.ok(remaining.answer.includes(facts.remainingOvers));

  const available = await askMatch('demo', 'Who won the toss and chose to bowl?');
  assert.equal(available.answer, 'That information is unavailable in the stored match data.');
});

test('Gemini hallucination is rejected and replaced by stored-data answer', async () => {
  await recordDelivery('demo', { batsmanRuns: 4 });

  const previousFetch = globalThis.fetch;
  const previousKey = env.ai.geminiApiKey;
  const requestedUrls = [];
  env.ai.geminiApiKey = 'test-gemini-key';
  globalThis.fetch = async (url) => {
    requestedUrls.push(String(url));
    return geminiResponse('R. Tendulkar scored 42 runs and the run rate is 99.50.');
  };

  try {
    const result = await askMatch('demo', 'Who is the top scorer?');
    assert.equal(result.source, 'fallback');
    assert.ok(!result.answer.includes('42'));
    assert.ok(!result.answer.includes('Tendulkar'));
    assert.ok(result.answer.includes('R. Sharma'));
    assert.equal(requestedUrls.length, 1);
    assert.match(requestedUrls[0], GEMINI_ENDPOINT);
    assert.match(requestedUrls[0], /key=test-gemini-key$/);
  } finally {
    globalThis.fetch = previousFetch;
    env.ai.geminiApiKey = previousKey;
  }
});

test('Gemini is the sole AI provider for commentary, Ask the Match and chat moderation', async () => {
  const result = await recordDelivery('demo', { batsmanRuns: 4 });
  const previousFetch = globalThis.fetch;
  const previousKey = env.ai.geminiApiKey;
  const previousModel = env.ai.geminiModel;
  const urls = [];
  const systems = [];

  env.ai.geminiApiKey = 'test-gemini-key';
  env.ai.geminiModel = 'gemini-test-model';
  globalThis.fetch = async (url, options) => {
    urls.push(String(url));
    const body = JSON.parse(options.body);
    const system = body.systemInstruction.parts[0].text;
    systems.push(system);
    if (/live cricket commentator/.test(system)) {
      return geminiResponse('Driven crisply through the gap for four.');
    }
    if (/Ask the Match/.test(system)) {
      return geminiResponse('R. Sharma is on strike with 4 runs.');
    }
    return geminiResponse('{"allowed": false, "reason": "spam"}');
  };

  try {
    const commentary = await enrichBallCommentary(result.ball, result.match);
    assert.equal(commentary, 'Driven crisply through the gap for four.');
    assert.equal((await Ball.findOne({ _id: result.ball._id })).commentary, commentary);
    const stored = await AICommentary.findOne({ ballId: result.ball._id });
    assert.equal(stored.ballSeq, result.ball.seq);
    assert.equal(stored.source, 'ai');
    assert.equal(stored.commentary, commentary);

    const answer = await askMatch('demo', 'How many runs has the current batsman scored?');
    assert.equal(answer.source, 'ai');
    assert.equal(answer.answer, 'R. Sharma is on strike with 4 runs.');

    const verdict = await moderateText('Great bowling!');
    assert.equal(verdict.allowed, false);
    assert.equal(verdict.reason, 'spam');
    assert.equal(verdict.source, 'ai');

    assert.equal(urls.length, 3);
    for (const url of urls) {
      assert.match(url, GEMINI_ENDPOINT);
      assert.ok(url.startsWith('https://generativelanguage.googleapis.com/v1beta/models/gemini-test-model:generateContent?key=test-gemini-key'));
    }
    assert.ok(systems.some((s) => /live cricket commentator/.test(s)));
    assert.ok(systems.some((s) => /Ask the Match/.test(s)));
    assert.ok(systems.some((s) => /chat moderator/.test(s)));
  } finally {
    globalThis.fetch = previousFetch;
    env.ai.geminiApiKey = previousKey;
    env.ai.geminiModel = previousModel;
  }
});

test('async commentary enrichment preserves delivery order and stays bound to its ball', async () => {
  const first = await recordDelivery('demo', { batsmanRuns: 4 });
  const second = await recordDelivery('demo', { batsmanRuns: 6 });
  const previousFetch = globalThis.fetch;
  const previousKey = env.ai.geminiApiKey;
  const prompts = [];
  let releaseFirst;
  const firstGate = new Promise((resolve) => {
    releaseFirst = resolve;
  });

  env.ai.geminiApiKey = 'test-gemini-key';
  globalThis.fetch = async (_url, options) => {
    const body = JSON.parse(options.body);
    const prompt = body.contents[0].parts[0].text;
    prompts.push(prompt);
    if (prompt.includes('"label":"4"')) await firstGate;
    return geminiResponse(`Ball ${prompts.length} grounded line.`);
  };

  try {
    scheduleCommentaryEnrichment(first.ball, first.match);
    scheduleCommentaryEnrichment(second.ball, second.match);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(prompts.length, 1, 'the second enrichment must wait for the first');

    releaseFirst();
    await waitFor(async () => (await AICommentary.countDocuments()) === 2);

    assert.ok(prompts[0].includes('"label":"4"'));
    assert.ok(prompts[1].includes('"label":"6"'));
    const bySeq = await AICommentary.find({}).sort({ ballSeq: 1 });
    assert.equal(bySeq[0].ballSeq, first.ball.seq);
    assert.equal(bySeq[0].commentary, 'Ball 1 grounded line.');
    assert.equal(bySeq[1].ballSeq, second.ball.seq);
    assert.equal(bySeq[1].commentary, 'Ball 2 grounded line.');
    assert.equal((await Ball.findOne({ _id: second.ball._id })).commentary, 'Ball 2 grounded line.');
  } finally {
    releaseFirst();
    globalThis.fetch = previousFetch;
    env.ai.geminiApiKey = previousKey;
  }
});

test('Gemini HTTP 429 logs one warning, pauses calls and keeps deterministic commentary', async () => {
  const deliveries = [];
  for (let i = 0; i < 3; i += 1) {
    deliveries.push(await recordDelivery('demo', { batsmanRuns: 4 }));
  }

  const previousFetch = globalThis.fetch;
  const previousKey = env.ai.geminiApiKey;
  const previousWarn = console.warn;
  const warnings = [];
  let fetchCalls = 0;

  env.ai.geminiApiKey = 'rate-limit-test-key';
  globalThis.fetch = async () => {
    fetchCalls += 1;
    return new Response('', { status: 429 });
  };
  console.warn = (...args) => warnings.push(args.join(' '));

  try {
    for (const { ball, match } of deliveries) {
      assert.equal(await enrichBallCommentary(ball, match), null);
    }
    assert.equal((await askMatch('demo', 'What is the current score?')).source, 'fallback');
    assert.equal((await moderateText('Great bowling!')).source, 'fallback');

    assert.equal(fetchCalls, 1, 'Gemini must not be called again during cooldown');
    assert.equal(warnings.length, 1);
    assert.match(warnings[0], /429/);
    assert.equal(await AICommentary.countDocuments(), 0);
    for (const { ball } of deliveries) {
      assert.equal((await Ball.findOne({ _id: ball._id })).commentary, ball.commentary);
      assert.match(ball.commentary, /Four runs/);
    }
  } finally {
    console.warn = previousWarn;
    globalThis.fetch = previousFetch;
    env.ai.geminiApiKey = previousKey;
  }
});

test('simulator interval and commentary display delay default to 15s and 12s, and are configurable via env', () => {
  assert.equal(resolveSimulatorIntervalMs(undefined), 15000);
  assert.equal(resolveSimulatorIntervalMs(''), 15000);
  assert.equal(resolveSimulatorIntervalMs('invalid'), 15000);
  assert.equal(resolveSimulatorIntervalMs('0'), 15000);
  assert.equal(resolveSimulatorIntervalMs('2500'), 2500);
  assert.equal(env.simulatorIntervalMs, 8000);

  assert.equal(resolveCommentaryDisplayMs(undefined), 12000);
  assert.equal(resolveCommentaryDisplayMs(''), 12000);
  assert.equal(resolveCommentaryDisplayMs('invalid'), 12000);
  assert.equal(resolveCommentaryDisplayMs('-1'), 12000);
  assert.equal(resolveCommentaryDisplayMs('12000'), 12000);
  assert.equal(env.commentaryDisplayMs, 8000);
});
