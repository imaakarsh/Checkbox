# Local Setup & Running Guide

## Quick Start

### Windows Users

1. **Start Redis** (choose one method):

   **Method A: WSL (Recommended)**
   ```bash
   # In WSL terminal
   sudo apt-get update
   sudo apt-get install redis-server
   redis-server
   ```

   **Method B: Docker**
   ```bash
   docker run -d -p 6379:6379 redis:latest
   ```

   **Method C: Direct Windows**
   - Download: https://github.com/tporadowski/redis/releases
   - Extract and run `redis-server.exe`

2. **Start the Node server** (in a new terminal):
   ```bash
   # Option 1: Run batch file (easiest)
   start.bat

   # Option 2: Run with node directly
   npm install
   node backend/server.js
   ```

3. **Open in browser**: http://localhost:3000

### macOS/Linux Users

```bash
# Install Redis
brew install redis          # macOS
sudo apt-get install redis-server  # Linux

# Start Redis
redis-server &

# Start Node server
npm install
node backend/server.js

# Visit http://localhost:3000
```

## Testing the App

Once running:

1. **Set a display name** in the header input field
2. **Click Login** to create a session
3. **Scroll around** the checkbox grid (1000x1000 checkboxes)
4. **Click checkboxes** to toggle them
5. **Open a second browser window** to same URL
6. **Toggle a checkbox in window 1** → see it update instantly in window 2
7. **Click rapidly** (16+ times/sec) → see "Rate limit exceeded" message

## Troubleshooting

**"Port 3000 already in use"**
```bash
# Change port in terminal before running
export PORT=3001
node backend/server.js
# Then visit http://localhost:3001
```

**"Cannot connect to Redis"**
- Make sure redis-server is running in another terminal
- Verify with: `redis-cli ping` (should return PONG)

**"WebSocket connection failed"**
- Check browser console (F12)
- Make sure you're logged in (set display name first)
- Check firewall allows WebSocket connections

## For the Demo Video

Record:
1. Login flow (set name → click Login)
2. Grid scrolling (show it loading checkboxes dynamically)
3. Checkbox toggle (click a few → see count update)
4. Real-time sync (2 windows, toggle in one, see in other)
5. Rate limiting (rapid clicks → error message)

Keep video under 3 minutes.
