# 1 Million Checkboxes

A real-time web application featuring an interactive grid of 1,000,000 checkboxes synchronized across connected clients using WebSockets, Redis coordination, and custom server-side rate limiting.

## Features

- **Virtualized Grid:** Renders only visible elements for a grid of 1,000,000 interactive checkboxes.
- **Real-Time Synchronization:** Synchronizes checkbox state across clients via WebSockets with automatic reconnection.
- **Efficient State Storage:** Uses Redis bitops (`bitfield`) for high-performance state storage, with an in-memory fallback mock.
- **Multi-Server Coordination:** Employs Redis Pub/Sub for cross-server message synchronization.
- **Server-Side Rate Limiting:** Restricts users to 15 toggles per second.
- **Session Authentication:** Simple display name login flow with session management.
- **Live Statistics & Activity Log:** Displays real-time counts of checked boxes and logs the last 5 user actions.
- **Responsive Interface:** Custom styling built with CSS Grid, Flexbox, animations, toast notifications, and error handling.

## Tech Stack

### Frontend
- HTML5
- CSS3 (Grid, Flexbox, Animations)
- Vanilla JavaScript (ES6+)
- WebSocket API

### Backend & Infrastructure
- **Node.js** HTTP server with WebSocket upgrade (`ws` library)
- **Express.js** (v5.2.1)
- **Redis** (v5.12.1) for state storage and coordination
- **express-session** & **connect-redis** for session management

## Prerequisites

- Node.js (v16+)
- Redis server running on `localhost:6379` (optional; an in-memory mock is used if Redis is unavailable)

## Installation

1. Clone the repository and navigate to the project directory:
   ```bash
   git clone https://github.com/imaakarsh/Checkbox.git
   cd Checkbox
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the Redis server in a separate terminal:
   ```bash
   redis-server
   ```

4. Start the application:
   ```bash
   node backend/server.js
   ```

5. Open `http://localhost:3000` in your browser. Enter a display name to log in and interact with the grid. Open additional browser windows to test multi-user real-time synchronization.

## Environment Variables

Configure environment variables in a `.env` file (refer to `.env.example`):

```env
PORT=3000                              # Server port (optional, default: 3000)
NODE_ENV=development                   # Environment
REDIS_URL=redis://localhost:6379       # Redis connection URL (optional; fallback to mock if omitted)
SESSION_SECRET=super-secret-key...     # Key for express-session encryption
```

## Architecture & Workflows

### Authentication Flow
The application uses a mock OIDC-like flow for demonstration purposes:
- The user submits a display name from the frontend, sending a `POST` request to `/api/auth/login`.
- The backend stores `req.session.userId` and `req.session.isLoggedIn` in the session store.
- `/api/auth/me` returns the session status.

#### API Endpoints
- `POST /api/auth/login` — Log in with a username.
- `POST /api/auth/logout` — Log out.
- `GET /api/auth/me` — Retrieve current authentication status.

### WebSocket Communication
1. Upon connecting, the client opens a WebSocket connection to the host and sends an `auth` message containing the username.
2. When a user toggles a checkbox, the client sends a `toggle` message:
   ```json
   {
     "type": "toggle",
     "index": 42,
     "value": true
   }
   ```
3. The server updates the bitfield in Redis (or the in-memory mock) and publishes an event to the `checkbox_events` Pub/Sub channel.
4. The server broadcasts an `update` message to all connected clients:
   ```json
   {
     "type": "update",
     "index": 42,
     "value": 1,
     "username": "alice",
     "totalChecked": 5234
   }
   ```
5. Clients receive the payload and update their local UI.

### Rate Limiting
- **Limit:** 15 toggles per second per user.
- **Identifier:** `session.userId` for authenticated users; `session.id` for anonymous users.
- **Storage:** Keyed in Redis as `ratelimit:<identifier>:<second>` (or `ratelimit:{userId}:{timestamp}`).
- **Window & Expiry:** Rolling 1-second window; keys expire after 2 seconds for cleanup.
- **Exceeding Limit:** If a client exceeds 15 toggles in a second, the server returns an `error` message and drops the toggle event.

## Redis Setup & Management

### Installation

- **Windows (WSL or native):**
  ```bash
  choco install redis-64
  ```
  Or download binaries from [Microsoft Archive Redis Releases](https://github.com/microsoftarchive/redis/releases).

- **macOS:**
  ```bash
  brew install redis
  brew services start redis
  ```

- **Linux:**
  ```bash
  sudo apt-get install redis-server
  sudo systemctl start redis-server
  ```

### Verification
Verify that Redis is running:
```bash
redis-cli ping
```
Expected output: `PONG`

### Storage Keys
- `checkboxes`: Bitfield storing the state of all 1,000,000 checkboxes.
- `ratelimit:{userId}:{timestamp}`: Counters for user rate limiting.

### Clearing Data
To clear stored state and counters:
```bash
redis-cli
```
```redis
FLUSHDB
EXIT
```

## Project Structure

- `backend/server.js` — Express application setup, HTTP server, and session configuration.
- `backend/websocket.js` — WebSocket server logic, Pub/Sub integration, and message handling.
- `backend/mockRedis.js` — In-memory Redis fallback used when a live Redis server is unavailable.
- `public/app.js` — Frontend logic, WebSocket client, UI rendering, and grid virtualization.

## Security Note

This is a demonstration project. The client sends a username alongside WebSocket messages to guarantee activity attribution when a session store is not configured in development. For production deployments, ensure appropriate session storage and authentication mechanisms are configured.

## License

ISC