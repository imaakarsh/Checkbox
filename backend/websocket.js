const WebSocket = require('ws');
const { pubClient, subClient, setCheckbox, getCheckedCount } = require('./redis');
const { checkRateLimit } = require('./rateLimiter');

const setupWebSocket = (server, sessionParser) => {
    const wss = new WebSocket.Server({ noServer: true });

    server.on('upgrade', (request, socket, head) => {
        sessionParser(request, {}, () => {
            if (!request.session.id) {
                socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
                socket.destroy();
                return;
            }

            wss.handleUpgrade(request, socket, head, (ws) => {
                wss.emit('connection', ws, request);
            });
        });
    });

    // Subscribe to Redis Pub/Sub for cross-server sync
    subClient.subscribe('checkbox_events', (message, channel) => {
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
        const identifier = request.session.userId || request.session.id;

        ws.on('message', async (message) => {
            try {
                const data = JSON.parse(message);
                
                if (data.type === 'toggle') {
                    const index = parseInt(data.index);
                    const value = data.value ? 1 : 0;

                    if (isNaN(index) || index < 0 || index >= 1000000) return;

                    const allowed = await checkRateLimit(identifier);
                    if (!allowed) {
                        ws.send(JSON.stringify({ type: 'error', message: 'Rate limit exceeded. Slow down.' }));
                        return;
                    }

                    await setCheckbox(index, value);
                    const totalChecked = await getCheckedCount();
                    const username = request.session.userId || 'Anonymous';
                    await pubClient.publish('checkbox_events', `${index}:${value}:${username}:${totalChecked}`);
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
