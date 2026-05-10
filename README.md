# 1 Million Checkboxes 

A real-time web application featuring an interactive grid of 1 million checkboxes with WebSocket synchronization, Redis coordination, and custom rate limiting.

## Project Overview

This project demonstrates a scalable real-time system where users can toggle checkboxes in a massive grid and see updates instantly across all connected clients. The backend handles concurrent users efficiently using Redis for state storage and WebSocket for real-time communication.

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
- connect-redis

**Infrastructure:**
- Redis for state storage and coordination
- Node.js HTTP server with WebSocket upgrade

## Features Implemented

- Virtualized grid rendering of 1,000,000 checkboxes (renders only visible boxes)
- Persistent bitfield state (stored in Redis or in-memory mock)
- WebSocket real-time broadcasting of checkbox updates
- Mock login flow and session handling
- Rate limiting for rapid toggles (server-side)
- In-memory Redis mock with pub/sub for single-process testing
- Live checkbox count statistics
- Activity log (last 5 user actions)
- Responsive UI with CSS Grid
- Error handling and toast notifications
- Automatic WebSocket reconnection

## How to Run Locally

### Prerequisites
- Node.js (v16+)
- Redis server running on `localhost:6379`

### Setup Steps

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/imaakarsh/Checkbox.git
   cd Checkbox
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

## Environment Variables Required

See `.env.example` for all available options:

```env
PORT=3000                              # Server port
NODE_ENV=development                   # Environment
REDIS_URL=redis://localhost:6379       # Redis connection
SESSION_SECRET=super-secret-key...     # Session encryption key
```

- `PORT` (optional) — server port, default 3000
- `REDIS_URL` (optional) — e.g. `redis://localhost:6379`. If omitted, mock Redis is used.
- `SESSION_SECRET` — secret for `express-session`. See `.env.example`.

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

## Auth Flow Explanation

The project implements a small mock OIDC-like flow for demo purposes:
- Frontend: user types a display name and clicks `Login` which POSTs to `/api/auth/login`.
- Backend: the login endpoint stores `req.session.userId` and `req.session.isLoggedIn` in the session and saves the session.
- `/api/auth/me` returns the current session login state.

**API Endpoints:**
- `POST /api/auth/login` - Login with username
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Check auth status

## WebSocket Flow Explanation

- The frontend opens a WebSocket to the same host. On connect the client sends an `auth` message with the current username (in addition to the server-side session where available).
- When a client toggles a checkbox the client sends a `toggle` message with `{type:'toggle', index, value, username}`.
- The server updates the bitfield (Redis or mock) and publishes a `checkbox_events` message (pub/sub) with the index, value, username and new total checked count.
- All connected clients receive `update` messages and update their local UI accordingly.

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

## Rate Limiting Logic Explanation

- The server enforces a per-identifier rate limit (default: 15 toggles/second):
- Identifier is `session.userId` if logged in, otherwise `session.id` for anonymous users.
- The rate limiter uses a small counter keyed by `ratelimit:<identifier>:<second>` and expires keys after 2 seconds.
- If a client exceeds the threshold the server responds with an `error` message and ignores the change.

### Implementation
- **Window Type:** Rolling 1-second windows
- **Storage:** Redis key per user per second
- **Limit:** 15 toggles per second
- **Expiry:** Keys expire after 2 seconds (cleanup)

## Screenshots or Demo Link

See YouTube demo video for:
- Login flow and auth
- Grid loading and scrolling
- Real-time checkbox toggle
- Multi-user synchronization
- Rate limit in action
- Activity log updates

<!-- Add actual demo link here if available -->

## Security Note

This is a demo project. The client currently sends a username with WebSocket messages to guarantee activity attribution when a session store is not configured in dev. For production, configure appropriate session storage and authentication.

## Files to Inspect

- `backend/server.js` — express app + session setup
- `backend/websocket.js` — WS handling, pub/sub and message handling
- `backend/mockRedis.js` — in-memory Redis mock used when real Redis is not reachable
- `public/app.js` — frontend UI, WS client, and virtualization logic

## License

ISC
