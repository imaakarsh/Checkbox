# 1 Million Checkboxes

Project overview
- A performant demo that renders 1,000,000 virtual checkboxes in the browser, supports realtime updates via WebSockets, and demonstrates session-based login (mock OIDC) and rate-limited toggle events. The project defaults to an in-memory mock Redis when a real Redis instance is not available so it is easy to run locally.

Tech stack
- Node.js (v18+)
- Express
- express-session
- WebSocket (`ws`)
- Redis (optional; a small in-memory mock is included for local dev)

Features implemented
- Virtualized grid rendering of 1,000,000 checkboxes (renders only visible boxes)
- Persistent bitfield state (stored in Redis or in-memory mock)
- WebSocket real-time broadcasting of checkbox updates
- Mock login flow and session handling
- Rate limiting for rapid toggles (server-side)
- In-memory Redis mock with pub/sub for single-process testing

How to run locally
1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and edit if needed:

```bash
cp .env.example .env
# Edit .env to set REDIS_URL or SESSION_SECRET
```

3. Start the server:

```bash
node backend/server.js
```

4. Open http://localhost:3000 in your browser.

Notes:
- If `REDIS_URL` is not set or a Redis server is unavailable, the app will use an in-memory mock Redis (no external dependencies required).

Environment variables required
- `PORT` (optional) — server port, default 3000
- `REDIS_URL` (optional) — e.g. `redis://localhost:6379`. If omitted, mock Redis is used.
- `SESSION_SECRET` — secret for `express-session`. See `.env.example`.

Redis setup instructions
- Local Redis (recommended for persistence):

  - macOS (Homebrew): `brew install redis` → `brew services start redis`
  - Linux (apt): `sudo apt install redis-server` → `sudo systemctl start redis`
  - Windows: use Redis for Windows builds or run Redis in Docker:

```bash
docker run -d --name redis -p 6379:6379 redis:7
```

- Confirm Redis is running: `redis-cli ping` (should reply `PONG`).
- Set `REDIS_URL=redis://localhost:6379` in `.env` and restart the app.

Auth flow explanation
- The project implements a small mock OIDC-like flow for demo purposes:
  - Frontend: user types a display name and clicks `Login` which POSTs to `/api/auth/login`.
  - Backend: the login endpoint stores `req.session.userId` and `req.session.isLoggedIn` in the session and saves the session.
  - `/api/auth/me` returns the current session login state.

WebSocket flow explanation
- The frontend opens a WebSocket to the same host. On connect the client sends an `auth` message with the current username (in addition to the server-side session where available).
- When a client toggles a checkbox the client sends a `toggle` message with `{type:'toggle', index, value, username}`.
- The server updates the bitfield (Redis or mock) and publishes a `checkbox_events` message (pub/sub) with the index, value, username and new total checked count.
- All connected clients receive `update` messages and update their local UI accordingly.

Rate limiting logic explanation
- The server enforces a per-identifier rate limit (default: 15 toggles/second):
  - Identifier is `session.userId` if logged in, otherwise `session.id` for anonymous users.
  - The rate limiter uses a small counter keyed by `ratelimit:<identifier>:<second>` and expires keys after 2 seconds.
  - If a client exceeds the threshold the server responds with an `error` message and ignores the change.

Screenshots / Demo
- Once the server is running, visit: http://localhost:3000
- The UI shows the header with the checked counter and a virtual grid. The activity log shows recent user actions.

Security note
- This is a demo project. The client currently sends a username with WebSocket messages to guarantee activity attribution when a session store is not configured in dev. For production, configure a persistent session store (Redis) and validate session ownership server-side before trusting client-sent usernames.

Files to inspect
- `backend/server.js` — express app + session setup
- `backend/websocket.js` — WS handling, pub/sub and message handling
- `backend/mockRedis.js` — in-memory Redis mock used when real Redis is not reachable
- `public/app.js` — frontend UI, WS client, and virtualization logic

If you want, I can:
- Add a repository screenshot image under `docs/` and commit it.
- Wire up a CI step to run a smoke test that starts the server and runs the websocket test script.
# 1 Million Checkboxes

A real-time web application featuring an interactive grid of 1 million checkboxes with WebSocket synchronization, Redis coordination, and custom rate limiting.

## Project Overview

This project demonstrates a scalable real-time system where users can toggle checkboxes in a massive grid and see updates instantly across all connected clients. The backend handles concurrent users, efficient state management, and rate limiting without external packages.

**Key Features:**
- 1 million interactive checkboxes in a virtualized grid
- Real-time updates via WebSocket across multiple users
- Efficient checkbox state storage using Redis bitops
- Custom rate limiting (15 toggles/second per user)
- Session-based authentication (login with username)
- Redis Pub/Sub for cross-server synchronization
- Live statistics (total checkboxes checked)
- Activity log showing recent user actions

## Tech Stack

**Frontend:**
- HTML5
- CSS3 (Grid, Flexbox, Animations)
- Vanilla JavaScript (ES6+)
- WebSocket API

**Backend:**
- Node.js
- Express.js (v5.2.1)
- WebSocket (ws library)
- Redis (v5.12.1)
- express-session

**Infrastructure:**
- Redis for state storage and coordination
- Node.js HTTP server with WebSocket upgrade

## Architecture

### Checkbox State Storage (Redis)
- **Bitfield Storage:** Uses Redis `SETBIT` and `BITCOUNT` for memory efficiency
- **1 Million Checkboxes = 125,000 bytes** (1M bits / 8 bits per byte)
- Each checkbox is stored as a single bit in a Redis key
- `BITCOUNT` command quickly counts all checked boxes

### Real-time Synchronization
- **WebSocket Connection:** Each client maintains a persistent WS connection
- **Redis Pub/Sub:** Backend publishes checkbox changes to `checkbox_events` channel
- **Broadcasting:** All connected clients receive updates via subscription
- **State Consistency:** Updates apply to local bit array and UI

### Rate Limiting
- **Per-User Windows:** Uses Redis keys with format `ratelimit:{userId}:{currentSecond}`
- **Rolling Windows:** Each second gets its own counter, expires after 2 seconds
- **Limit:** 15 toggles per second per user
- **No External Packages:** Custom implementation using Redis `INCR` and `EXPIRE`

### Authentication
- **Session-Based:** express-session stores user login state
- **Simple Login:** Username-based auth for demo purposes
- **Logged-in Users:** Full read/write access with rate limiting
- **Anonymous Users:** Session ID used for rate limiting

## Features Implemented

✅ 1 million checkbox grid with virtual scrolling  
✅ Real-time checkbox toggle with WebSocket  
✅ Cross-browser synchronization (multiple tabs/windows)  
✅ Live checkbox count statistics  
✅ Activity log (last 5 user actions)  
✅ Custom rate limiting (15 toggles/sec)  
✅ Session-based authentication  
✅ Redis Pub/Sub coordination  
✅ Efficient bitfield state storage  
✅ Responsive UI with CSS Grid  
✅ Error handling and toast notifications  
✅ Automatic WebSocket reconnection  

## How to Run Locally

### Prerequisites
- Node.js (v16+)
- Redis server running on `localhost:6379`

### Setup Steps

1. **Clone and install dependencies:**
   ```bash
   cd "e:\1M Ch3ckboxx"
   npm install
   ```

2. **Start Redis server** (in another terminal):
   ```bash
   redis-server
   ```
   Or if Redis is installed globally:
   ```bash
   redis-cli
   ```

3. **Start the application:**
   ```bash
   node backend/server.js
   ```
   Server will start on `http://localhost:3000`

4. **Open in browser:**
   - Visit `http://localhost:3000`
   - Set a display name and login
   - Interact with the checkbox grid
   - Open another browser window to see real-time synchronization

### Development

The project structure:
```
.
├── backend/
│   ├── server.js          # Express server & API routes
│   ├── websocket.js       # WebSocket setup & message handling
│   ├── redis.js           # Redis initialization & operations
│   └── rateLimiter.js     # Rate limiting logic
├── public/
│   ├── index.html         # Frontend HTML
│   ├── app.js             # Client-side logic
│   └── style.css          # Styling
├── package.json
├── .env                   # Environment variables
└── README.md
```

## Environment Variables

See `.env.example` for all available options:

```env
PORT=3000                              # Server port
NODE_ENV=development                   # Environment
REDIS_URL=redis://localhost:6379       # Redis connection
SESSION_SECRET=super-secret-key...     # Session encryption key
```

## Redis Setup Instructions

### Installation

**Windows (using WSL or native):**
```bash
# Using Chocolatey (if installed)
choco install redis-64

# Or download from: https://github.com/microsoftarchive/redis/releases
```

**macOS:**
```bash
brew install redis
brew services start redis
```

**Linux:**
```bash
sudo apt-get install redis-server
sudo systemctl start redis-server
```

### Verify Installation

```bash
redis-cli ping
# Should output: PONG
```

### Data Storage

- Checkbox states are stored in key: `checkboxes`
- Rate limit counters use keys: `ratelimit:{userId}:{timestamp}`
- Both persist in Redis by default

### Clearing Data (Optional)

```bash
redis-cli
> FLUSHDB          # Clear all data
> EXIT
```

## Authentication Flow

1. **Anonymous State:** User visits `/` without authentication
2. **Login Form:** User enters display name in header
3. **Session Creation:** POST to `/api/auth/login` creates session
4. **State Check:** GET `/api/auth/me` verifies login on page load
5. **WebSocket Auth:** Session ID validated during WebSocket upgrade
6. **Logout:** POST to `/api/auth/logout` destroys session

**API Endpoints:**
- `POST /api/auth/login` - Login with username
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Check auth status

## WebSocket Flow

### Connection
1. Client initiates WebSocket connection to `/` (same origin)
2. Server validates session ID during WebSocket upgrade
3. Unauthorized requests (no session) get 401 response
4. Authorized connection subscribes to Redis `checkbox_events`

### Message Format - Client to Server
```json
{
  "type": "toggle",
  "index": 42,
  "value": true
}
```

### Message Format - Server to Client
```json
{
  "type": "update",
  "index": 42,
  "value": 1,
  "username": "alice",
  "totalChecked": 5234
}
```

### Broadcasting
1. Client sends toggle event via WebSocket
2. Server validates index and applies rate limit
3. Server updates Redis bitfield
4. Server publishes to `checkbox_events` via Pub/Sub
5. All subscribed servers receive update
6. Each server broadcasts to its connected clients

### Reconnection
- Clients auto-reconnect after 3 seconds if connection drops
- On reconnect, full state is fetched from `/api/state`
- No data loss due to Redis persistence

## Rate Limiting Logic

### Implementation
- **Window Type:** Rolling 1-second windows
- **Storage:** Redis key per user per second
- **Limit:** 15 toggles per second
- **Expiry:** Keys expire after 2 seconds (cleanup)

### Pseudocode
```
currentSecond = floor(now / 1000)
key = "ratelimit:{userId}:{currentSecond}"
count = INCR key
EXPIRE key 2
if count > 15:
    reject request
else:
    allow request
```

### Behavior
- Users can toggle up to 15 checkboxes per second
- 16th toggle in same second returns error
- Error message: "Rate limit exceeded. Slow down."
- Toast notification shown to user
- No HTTP 429 response—just WebSocket message

### Why This Works
- Simple, no library needed
- Redis atomicity ensures accuracy
- Per-second buckets are efficient
- Logged-in users tracked by ID, anonymous by session

## Performance Considerations

### Frontend Optimization
- **Virtual Scrolling:** Only renders visible checkbox DOM elements
- **Padding:** Renders 3 extra rows/cols beyond viewport
- **DOM Reuse:** Updates existing elements instead of removing
- **Bit Operations:** Local state uses Uint8Array for minimal memory
- **Lazy Rendering:** Only renders on scroll (requestAnimationFrame)

### Backend Optimization
- **Bitfield Storage:** 125KB for 1 million checkboxes (vs. 1MB+ for JSON)
- **BITCOUNT:** Native Redis command counts in O(N) on bits
- **Pub/Sub:** Scales horizontally across multiple servers
- **Session Validation:** Only on WebSocket upgrade (not per message)

### Scalability
- **Multi-Server:** Redis Pub/Sub coordinates across instances
- **Memory Efficient:** Bitfield uses ~0.125 bits per checkbox
- **Concurrent Users:** Rate limiting prevents abuse
- **State Consistency:** Redis is single source of truth

## Screenshots / Demo

See YouTube demo video for:
- Login flow and auth
- Grid loading and scrolling
- Real-time checkbox toggle
- Multi-user synchronization
- Rate limit in action
- Activity log updates

## Known Limitations

1. **Session Storage:** Uses memory store (session-store)—use redis store in production
2. **Auth:** Simple username auth—use OAuth2/OIDC in production
3. **HTTPS:** Not configured—add for production
4. **Persistence:** Redis data persists by default—clear with `FLUSHDB` if needed

## Future Improvements

- OAuth2/OIDC integration
- Persistent session store in Redis
- WebSocket message compression
- Horizontal scaling with Redis Streams
- Undo/redo functionality
- Checkbox groups/categories
- User-specific checkboxes

## Troubleshooting

**Server won't start:**
- Check Redis is running: `redis-cli ping`
- Check port 3000 is free: `netstat -tuln | grep 3000`
- Check .env file exists and has REDIS_URL

**WebSocket connection fails:**
- Check browser console for errors
- Ensure session exists (login first)
- Check firewall allows WebSocket

**Rate limiting blocking too much:**
- Current limit is 15 toggles/second
- Can be adjusted in `backend/rateLimiter.js`
- Increase `MAX_TOGGLES_PER_SECOND` constant

**Checkbox state not syncing:**
- Check Redis connection: `redis-cli PING`
- Check WebSocket is connected in browser DevTools
- Restart server to ensure Pub/Sub is active

## License

ISC

## Author

Web Dev Cohort 2026
#   C h e c k b o x  
 