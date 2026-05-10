const redis = require('redis');

const client = redis.createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
const pubClient = client.duplicate();
const subClient = client.duplicate();

const initRedis = async () => {
    client.on('error', (err) => console.error('Redis Client Error', err));
    pubClient.on('error', (err) => console.error('Redis Pub Client Error', err));
    subClient.on('error', (err) => console.error('Redis Sub Client Error', err));

    await Promise.all([
        client.connect(),
        pubClient.connect(),
        subClient.connect()
    ]);
    console.log('Redis connected successfully.');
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

module.exports = {
    initRedis,
    client,
    pubClient,
    subClient,
    getAllCheckboxes,
    setCheckbox,
    getCheckedCount
};
