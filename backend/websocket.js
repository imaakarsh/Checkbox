const WebSocket = require('ws');
const redisModule = require('./redis');
const { checkRateLimit } = require('./rateLimiter');

const setupWebSocket = (server, sessionParser) => {
    const wss = new WebSocket.Server({ noServer: true });
    
    // Extract the store from sessionParser
    const store = sessionParser.store;

    server.on('upgrade', (request, socket, head) => {
        // Create a proper response-like object for the session parser
        class DummyResponse {
            constructor() {
                this.headers = {};
            }
            setHeader(name, value) {
                this.headers[name] = value;
            }
            end() {}
        }
        
        const response = new DummyResponse();
        
        sessionParser(request, response, () => {
            // After sessionParser runs, request.session should be populated
            wss.handleUpgrade(request, socket, head, (ws) => {
                wss.emit('connection', ws, request);
            });
        });
    });

    // Subscribe to Redis Pub/Sub for cross-server sync
    redisModule.subClient.subscribe('checkbox_events', (message, channel) => {
        const [index, value, username, totalChecked] = message.split(':');
        const payload = JSON.stringify({
            type: 'update',
            index: parseInt(index),
            value: parseInt(value),
            username: username || 'Anonymous',
            totalChecked: parseInt(totalChecked)
        });

        wss.clients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(payload);
            }
        });
    });

    wss.on('connection', (ws, request) => {
        // Use userId if logged in, otherwise use session.id for anonymous rate limiting
        const identifier = request.session?.userId || request.session?.id;
        
        // Variable to store username for this connection (will be set via auth message)
        let connectionUsername = request.session?.userId || 'Anonymous';

        ws.on('message', async (message) => {
            try {
                const data = JSON.parse(message);

                if (data.type === 'auth') {
                    // Client sends username on connect
                    connectionUsername = data.username || 'Anonymous';
                } else if (data.type === 'toggle') {
                    const index = parseInt(data.index);
                    const value = data.value ? 1 : 0;

                    // If client provided username with the toggle, prefer it
                    if (data.username) {
                        connectionUsername = data.username;
                    }

                    if (isNaN(index) || index < 0 || index >= 1000000) return;

                    const allowed = await checkRateLimit(identifier);
                    if (!allowed) {
                        ws.send(JSON.stringify({ type: 'error', message: 'Rate limit exceeded. Slow down.' }));
                        return;
                    }

                    await redisModule.setCheckbox(index, value);
                    const totalChecked = await redisModule.getCheckedCount();
                    await redisModule.pubClient.publish('checkbox_events', `${index}:${value}:${connectionUsername}:${totalChecked}`);
                }
            } catch (err) {
                console.error('WS Error:', err);
            }
        });

        ws.on('error', console.error);
    });

    return wss;
};

module.exports = { setupWebSocket };
