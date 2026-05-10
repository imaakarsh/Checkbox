const redis = require('redis');
const { MockRedisClient } = require('./mockRedis');

let client, pubClient, subClient;
let useMock = false;

const initRedis = async () => {
    try {
        client = redis.createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379', socket: { reconnectStrategy: () => false } });
        pubClient = client.duplicate();
        subClient = client.duplicate();

        // Suppress error logging during connection attempt
        const onError = (err) => { /* suppress */ };
        client.on('error', onError);
        pubClient.on('error', onError);
        subClient.on('error', onError);

        // Connect with 2 second timeout
        const timeout = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Redis connection timeout')), 2000)
        );

        await Promise.race([
            Promise.all([
                client.connect(),
                pubClient.connect(),
                subClient.connect()
            ]),
            timeout
        ]);

        console.log('✅ Real Redis connected successfully.');
    } catch (err) {
        console.log('⚠️  Real Redis not available. Using in-memory mock (test mode).');
        useMock = true;
        client = new MockRedisClient();
        pubClient = new MockRedisClient();
        subClient = new MockRedisClient();

        await Promise.all([
            client.connect(),
            pubClient.connect(),
            subClient.connect()
        ]);
    }
};

const CHECKBOX_KEY = 'checkboxes';

const getAllCheckboxes = async () => {
    // Return buffer to send as ArrayBuffer to the client
    const buffer = await client.getCommandOptions({ returnBuffers: true }).get(CHECKBOX_KEY);
    if (!buffer) {
        return Buffer.alloc(125000); // 1 million bits / 8
    }
    if (buffer.length < 125000) {
        const padded = Buffer.alloc(125000);
        buffer.copy(padded);
        return padded;
    }
    return buffer;
};

const setCheckbox = async (index, value) => {
    await client.setBit(CHECKBOX_KEY, index, value ? 1 : 0);
};

const getCheckedCount = async () => {
    return await client.bitCount(CHECKBOX_KEY);
};

const getClient = () => client;
const getPubClient = () => pubClient;
const getSubClient = () => subClient;

module.exports = {
    initRedis,
    get client() { return client; },
    get pubClient() { return pubClient; },
    get subClient() { return subClient; },
    getAllCheckboxes,
    setCheckbox,
    getCheckedCount
};
