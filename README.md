# Krikbuzz Live

AI-powered real-time cricket match centre built with the MERN stack, Socket.IO, Redux Toolkit and a Google Gemini AI service layer.

> **Build status:** All 7 phases complete. Verified with **46 automated tests** (28 backend + 18 frontend) and a production client build.

## Architecture overview

```text
React (Vite + Tailwind)
   │  REST (Axios) ──────────────────────────► Express controllers
   │  WebSocket (/ws) ◄──────────────────────► Socket.IO hub (rooms per match)
   ▼                                                 │
Redux Toolkit (feature slices)                        ▼
   │                                         Services (business logic)
   └──────────────────────────────────────────► Mongoose models ──► MongoDB
                                                      ▲
                                        Ball simulator / AI services
```

- **Controllers** only parse HTTP requests and send responses.
- **Services** own business logic (score calculation, simulation, predictions, chat, AI).
- **Models** define Mongoose schemas and indexes.
- **Sockets** manage rooms, broadcasts and sequence-based replay.
- **AI** uses Google Gemini exclusively for commentary, Ask the Match and chat moderation, with deterministic fallbacks so the app never breaks without `GEMINI_API_KEY`.

### Sequence-based live delivery guarantee

Every generated ball receives a monotonically increasing `seq` stored on the `Match` document via an atomic `$inc`. The ball is persisted with a unique `(matchId, seq)` index and broadcast to the `match:<matchId>` Socket.IO room as:

```json
{ "type": "ball", "seq": 101, "matchId": "demo", "ball": {} }
```

Clients track their latest `seq`. On connect/reconnect they send `since=<lastSeq>`; the server replays all balls with `seq > since` in ascending order, and both client and server deduplicate by `seq`. This makes missed-delivery recovery deterministic even with dozens of concurrent spectators.

## Final folder structure

```text
krikbuzz-live/
├── client/
│   ├── index.html
│   ├── public/
│   ├── src/
│   │   ├── app/store.js
│   │   ├── assets/
│   │   ├── components/{common,layout,scoreboard,commentary,predictions,leaderboard,chat,ai}/
│   │   ├── pages/{Home,Login,Signup,MatchDetails,Leaderboard,AdminDashboard}.jsx
│   │   ├── features/{app,auth,matches,scoreboard,balls,predictions,leaderboard,chat,ai}/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── sockets/
│   │   ├── utils/
│   │   ├── tests/
│   │   ├── vitest.config.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── node_modules/
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── vitest.config.js
├── server/
│   ├── src/
│   │   ├── config/{env,db}.js
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middleware/{errorHandler,notFound,auth,validate}.js
│   │   ├── sockets/index.js
│   │   ├── simulators/
│   │   ├── ai/
│   │   ├── validators/
│   │   ├── utils/ApiError.js
│   │   ├── constants/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   ├── node_modules/
│   ├── package.json
│   ├── package-lock.json
│   └── tests/{setup.js,phase2,phase3,phase4,phase5,contract}.test.js
├── .gitignore
└── README.md
```

`client/` and `server/` are two independent npm projects — there is intentionally no root `package.json` or root `node_modules`.

## Phase 1 — Setup and verification

### Prerequisites

- Node.js 18+ (Node 24 recommended) and npm 10+
- MongoDB running locally at `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### Install (inside each project)

```bash
cd server && npm install
cd ../client && npm install
```

Each folder gets its own `node_modules/` and `package-lock.json`; nothing is hoisted to the repository root.

### Configure environment

```bash
copy server\.env.example server\.env
copy client\.env.example client\.env.local
```

Edit `server/.env` at minimum: set `JWT_SECRET` to a long random string and confirm `MONGODB_URI` points to your MongoDB instance.

### Run (two terminals)

```bash
# Terminal 1 — API + Socket.IO
cd server
npm run dev

# Terminal 2 — React + Vite (proxies /api and /ws to :5000)
cd client
npm run dev
```

- Backend API: `http://localhost:5000` (`GET /api/health` → `{"status":"ok"}`)
- Socket.IO hub: `ws://localhost:5000/ws?matchId=demo&since=0`
- Frontend: `http://localhost:5173`

### Build

```bash
cd client && npm run build
```

## Frontend overview

- **8 Redux Toolkit slices:** `auth`, `matches`, `scoreboard`, `balls`, `predictions`, `leaderboard`, `chat`, `ai` (plus the initial `app` connection slice).
- **Pages:** `Home`, `Login`, `Signup`, `MatchDetails`, `Leaderboard`, `AdminDashboard`, styled mobile-first with a dark navy/pitch-green Tailwind theme.
- **Live client (`client/src/sockets/matchSocket.js`):** one Socket.IO connection outside React with automatic reconnect, `subscribe` replay from the last received `seq`, deduplication in `ballsSlice`, and REST gap catch-up (`GET /api/matches/:id/balls?since=`) if a live delivery arrives with a skipped sequence.
- **Paced commentary (`client/src/hooks/useCommentaryFeed.js`, `utils/commentaryPacing.js`, `BallFeed.jsx`):** balls already bowled show immediately; new balls are revealed one at a time, at least `COMMENTARY_DISPLAY_MS` apart (default 12000 ms, sent via `sync:config`). If more than 4 are waiting, the feed skips forward to stay near live. Viewers can pause and resume. The scoreboard is not delayed.
- **Match centre tabs:** Next-over predictions, AI-moderated fan chat, grounded Ask the Match assistant, and live leaderboard alongside the scoreboard and ball-by-ball commentary feed.
- **Loading, empty and error states** are provided on every data surface; all interactive prediction/chat/admin features are guarded by JWT and server-side roles.

## API contract

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check ✅ |
| POST | `/api/auth/signup` | User signup ✅ |
| POST | `/api/auth/login` | User login ✅ |
| GET | `/api/matches` | List matches ✅ |
| GET | `/api/matches/:id/balls?since=:seq` | Fetch missed balls ✅ |
| POST | `/api/matches/:id/predictions` | Submit prediction ✅ |
| GET | `/api/matches/:id/leaderboard` | Get leaderboard ✅ |
| POST | `/api/matches/:id/chat` | Send chat message ✅ |
| POST | `/api/matches/:id/ask` | Ask AI about match ✅ |
| POST | `/api/matches/:id/simulate` | Admin-only simulation control ✅ |

### Live engine notes

- The `demo` simulator starts automatically at boot, emits a delivery every `SIMULATOR_INTERVAL_MS` (default 15000 ms, configurable via env), loops innings forever and preserves strictly increasing sequence numbers across loops.
- A MongoDB lease (`simulatorLeaseOwner` / `simulatorLeaseExpiresAt`) prevents duplicate simulators across multiple server processes; a `globalThis` guard prevents duplicate timers within one process.
- On connect/reconnect, clients pass `matchId` and `since=<lastSeq>` to `/ws`; the server replays missed balls from MongoDB in ascending `seq` order, joins the match room, then sends `sync:match` for exact scoreboard reconciliation.
- Admin simulation payload: `{ "action": "step" | "start" | "stop" | "reset", "count": 1..12 }` with `Authorization: Bearer <admin token>`.

### AI & safety notes

- One Gemini-only interface (`server/src/ai/provider.js`) serves commentary, Ask the Match and chat moderation using `GEMINI_API_KEY` and `GEMINI_MODEL`. Without a key, every feature uses deterministic, stored-data-only fallbacks.
- Ball commentary is enriched asynchronously **after** broadcast through an ordered, single-delivery-at-a-time queue so updates never overtake newer deliveries. Each ball always carries deterministic fallback commentary derived from its actual fields until Gemini's line arrives. Failed AI calls fall back quietly; an HTTP 429 rate limit logs one warning and pauses Gemini calls for 60 seconds.
- Ask the Match builds grounded facts from MongoDB before calling any LLM and rejects answers containing numbers or player names not present in stored data.
- Chat moderation always runs a deterministic abuse filter; AI moderation adds semantic checks when configured. Blocked messages return HTTP 422 and are never stored or broadcast. Chat is limited to 5 accepted messages per user per 10 seconds (MongoDB-backed).

### Socket.IO event contract

Connect to `/ws?matchId=demo&since=<lastSeq>` (client emits `subscribe` with `{ matchId, since }` on reconnect; an optional ack returns `{ ok, matchId, since, replayed, currentSeq }`).

| Direction | Event | Payload |
|---|---|---|
| Server → client | `sync:config` | `{ commentaryDisplayMs, simulatorIntervalMs }` sent on connect so the client paces commentary at the configured delay |
| Server → client | `ball` | `{ type: 'ball', seq, matchId, ball }` on replay; adds `scoreboard` snapshot on live broadcast |
| Server → client | `sync:match` | Full authoritative `Match` snapshot after replay |
| Server → client | `match:update` | `Match` snapshot on innings/state transition |
| Server → client | `commentary:update` | `{ ballId, seq, commentary, source }` from async AI enrichment |
| Server → client | `chat:message` | Persisted, sanitized and moderated `ChatMessage` |
| Server → client | `leaderboard:update` | `{ matchId, leaderboard }` on prediction submit/score |
| Server → client | `prediction:scored` | `{ matchId, innings, over, runs, actualBucket, scoredCount }` |
| Server → client | `sync:error` | `{ message }` when replay cannot complete |

### Environment variables

| File | Variable | Purpose |
|---|---|---|
| `server/.env` | `PORT`, `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN` | Core server and database |
| `server/.env` | `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CLIENT_URL` | Admin bootstrap and comma-separated CORS origins (dev also allows `localhost` ↔ `127.0.0.1`) |
| `server/.env` | `SIMULATOR_INTERVAL_MS` | Delivery cadence in ms (default 15000, ~15s per ball) |
| `server/.env` | `COMMENTARY_DISPLAY_MS` | Minimum on-screen time per ball commentary in ms (default 12000; sent to clients on connect via `sync:config`) |
| `server/.env` | `GEMINI_API_KEY`, `GEMINI_MODEL` | Only AI provider (optional; deterministic fallbacks when unset); `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite` |
| `server/.env` | `REDIS_URL` | Optional Socket.IO Redis adapter for horizontal scaling |
| `client/.env.local` | `VITE_API_URL`, `VITE_WS_URL` | REST/WS base URLs (blank = same origin; Vite dev proxies to `:5000`) |

Local demo admin: `admin@krikbuzz.local` / `Admin@12345` (override in `.env`; production requires an explicit `JWT_SECRET`).

### Testing and verification

```bash
cd server && npm test   # 28 backend tests (node --test)
cd ../client && npm test # 18 frontend tests (vitest)
cd ../client && npm run build  # production Vite build
```

Backend tests use isolated MongoDB databases per file (`krikbuzz_test_*`), ignore local AI keys via `tests/setup.js`, and run with `--test-concurrency=1` so the 50-client Socket.IO broadcast latency check (< 1 second) stays deterministic. Coverage includes:

- Cricket scoring rules (legal balls only for overs/run rate, extras, wickets, strike rotation, monotonic sequences)
- All required REST endpoints, JWT auth, server-side admin role enforcement and validation errors
- Ordered, duplicate-free Socket.IO replay on reconnect and 50 simultaneous clients receiving a delivery within 1s
- Prediction locking, uniqueness, 10/3/0 scoring, leaderboard ranking and server-only point assignment
- Chat persistence, sanitization, AI/fallback moderation (HTTP 422), 5 messages/10s rate limit and room-scoped broadcast
- Grounded AI commentary and Ask the Match, including rejection of fabricated statistics
- Frontend Redux slice invariants (ordered feed deduplication, scoreboard staleness guard, auth/chat/AI state) and formatting utilities
