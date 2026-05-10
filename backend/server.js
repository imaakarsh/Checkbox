const express = require('express');
const session = require('express-session');
const path = require('path');
const http = require('http');
const { initRedis, getAllCheckboxes, getCheckedCount } = require('./redis');
const { setupWebSocket } = require('./websocket');

const app = express();
const server = http.createServer(app);

// Use a simple memory store for sessions for local dev. In production, use connect-redis.
const sessionParser = session({
    secret: 'super-secret-key-1m-checkboxes',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false } // Set secure: true if HTTPS
});

app.use(sessionParser);
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());

// Mock OIDC Auth Routes
app.post('/api/auth/login', (req, res) => {
    const { username } = req.body;
    if (username) {
        req.session.userId = username;
        req.session.isLoggedIn = true;
        res.json({ success: true, username });
    } else {
        res.status(400).json({ success: false, message: 'Username required' });
    }
});

app.post('/api/auth/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

app.get('/api/auth/me', (req, res) => {
    if (req.session.isLoggedIn) {
        res.json({ loggedIn: true, username: req.session.userId });
    } else {
        res.json({ loggedIn: false });
    }
});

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
    await initRedis();
    setupWebSocket(server, sessionParser);
    
    server.listen(PORT, () => {
        console.log(`Server listening on port ${PORT}`);
    });
};

startServer().catch(console.error);
