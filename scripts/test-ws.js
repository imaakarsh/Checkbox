const WebSocket = require('ws');
const http = require('http');

async function testWebSocket() {
    console.log('🧪 Testing WebSocket...\n');

    // First, create a session
    const server = http.createServer();
    const sessionId = 'test-session-123';

    // Connect to WS
    const ws = new WebSocket('ws://localhost:3000');

    ws.on('open', async () => {
        console.log('✅ WebSocket connected');

        // Test 1: Send a checkbox toggle
        console.log('📤 Sending toggle event for checkbox 42...');
        ws.send(JSON.stringify({
            type: 'toggle',
            index: 42,
            value: true
        }));

        // Test 2: Send rapid clicks to test rate limiting
        console.log('📤 Sending 20 rapid toggles (should hit rate limit)...');
        for (let i = 0; i < 20; i++) {
            ws.send(JSON.stringify({
                type: 'toggle',
                index: i,
                value: true
            }));
        }
    });

    ws.on('message', (data) => {
        const msg = JSON.parse(data);
        if (msg.type === 'update') {
            console.log(`📥 Received update: checkbox ${msg.index} = ${msg.value}, total checked = ${msg.totalChecked}`);
        } else if (msg.type === 'error') {
            console.log(`⚠️  Received error: ${msg.message}`);
        }
    });

    ws.on('error', (err) => {
        console.error('❌ WebSocket error:', err.message);
    });

    ws.on('close', () => {
        console.log('\n✅ Test completed!');
        process.exit(0);
    });

    // Auto-close after 3 seconds
    setTimeout(() => ws.close(), 3000);
}

testWebSocket();
