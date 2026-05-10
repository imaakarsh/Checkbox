const express = require('express');
const session = require('express-session');
const path = require('path');
const http = require('http');
const redisModule = require('./redis');
const { initRedis, getAllCheckboxes, getCheckedCount } = redisModule;
const { setupWebSocket } = require('./websocket');
// Support different `connect-redis` exports (CJS/ESM interop)
let RedisStore;
try {
    const createRedisStore = require('connect-redis');
    RedisStore = createRedisStore && (createRedisStore.default ? createRedisStore.default(session) : createRedisStore(session));
} catch (err) {
    console.warn('connect-redis not available or failed to load:', err && err.message);
}

const app = express();
const server = http.createServer(app);

// Store to track logged-in users by session ID
const loggedInUsers = new Map();

// We'll create session parser after initializing Redis so we can back it with RedisStore
app.use(express.json());

app.use(express.static(path.join(__dirname, '../public')));

// Mock OIDC Auth Routes
// NOTE: auth routes are registered after session middleware is initialized below

// Initial state API
app.get('/api/state', async (req, res) => {
    try {
        const buffer = await getAllCheckboxes();
        res.setHeader('Content-Type', 'application/octet-stream');
        res.send(buffer);
    } catch (err) {
        console.error('State API Error:', err);
        res.status(500).send('Internal Server Error');
    }
});

app.get('/api/stats', async (req, res) => {
    try {
        const count = await getCheckedCount();
        res.json({ totalChecked: count });
    } catch (err) {
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    // Initialize redis (real or mock)
    await initRedis();

    // Create session parser backed by Redis store
    // Use Redis-backed sessions when a compatible RedisStore is available;
    // otherwise fall back to the default MemoryStore (good for local dev).
    let sessionOptions = {
        secret: process.env.SESSION_SECRET || 'super-secret-key-1m-checkboxes',
        resave: false,
        saveUninitialized: true,
        cookie: { secure: false }
    };

    try {
        if (RedisStore && (typeof RedisStore === 'function' || typeof RedisStore === 'object')) {
            // Some connect-redis versions export a factory, others export a class.
            try {
                sessionOptions.store = new RedisStore({ client: redisModule.client });
                console.log('Using Redis-backed session store.');
            } catch (err) {
                console.warn('Failed to instantiate RedisStore, falling back to MemoryStore:', err && err.message);
            }
        }
    } catch (err) {
        console.warn('RedisStore not configured, using default session store.');
    }

    const sessionParser = session(sessionOptions);

    // Register session middleware after store is ready
    app.use(sessionParser);

    // Static files (already mounted) - ensure JSON middleware remains
    app.use(express.json());

    // Auth routes (require sessions)
    app.post('/api/auth/login', (req, res) => {
        const { username } = req.body;
        if (!req.session) {
            console.error('Auth login: req.session is undefined');
            return res.status(500).json({ success: false, message: 'Session middleware not initialized' });
        }
        if (username) {
            req.session.userId = username;
            req.session.isLoggedIn = true;
            req.session.save((err) => {
                if (err) {
                    console.error('Session save error:', err);
                    res.status(500).json({ success: false, message: 'Session error' });
                    return;
                }
                res.json({ success: true, username });
            });
        } else {
            res.status(400).json({ success: false, message: 'Username required' });
        }
    });

    app.post('/api/auth/logout', (req, res) => {
        if (!req.session) {
            console.error('Auth logout: req.session is undefined');
            return res.status(500).json({ success: false, message: 'Session middleware not initialized' });
        }
        req.session.destroy();
        res.json({ success: true });
    });

    app.get('/api/auth/me', (req, res) => {
        if (!req.session) {
            console.error('Auth me: req.session is undefined');
            return res.json({ loggedIn: false });
        }
        if (req.session.isLoggedIn) {
            res.json({ loggedIn: true, username: req.session.userId });
        } else {
            res.json({ loggedIn: false });
        }
    });

    // Wire websocket with session parser so it can read sessions from the store
    setupWebSocket(server, sessionParser);

    server.listen(PORT, () => {
        console.log(`Server listening on port ${PORT}`);
    });
};

startServer().catch(console.error);
