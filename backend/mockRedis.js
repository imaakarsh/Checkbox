// Simple in-memory Redis mock for testing without real Redis
const EventEmitter = require('events');

// Shared pub/sub subscribers across all mock client instances
const SHARED_SUBSCRIBERS = new Map();

class MockRedisClient extends EventEmitter {
  constructor() {
    super();
    this.data = new Map();
    this.bitfield = Buffer.alloc(125000); // 1M bits = 125KB
  }

  async connect() {
    console.log('[Mock Redis] Connected');
    return this;
  }

  async disconnect() {
    console.log('[Mock Redis] Disconnected');
  }

  duplicate() {
    return new MockRedisClient();
  }

  async get(key) {
    return this.data.get(key) || null;
  }

  async set(key, value) {
    this.data.set(key, value);
    return 'OK';
  }

  async incr(key) {
    const val = (this.data.get(key) || 0) + 1;
    this.data.set(key, val);
    return val;
  }

  async expire(key, seconds) {
    setTimeout(() => this.data.delete(key), seconds * 1000);
    return 1;
  }

  async setBit(key, offset, value) {
    const byteIndex = Math.floor(offset / 8);
    const bitIndex = offset % 8;
    if (value) {
      this.bitfield[byteIndex] |= (1 << (7 - bitIndex));
    } else {
      this.bitfield[byteIndex] &= ~(1 << (7 - bitIndex));
    }
    return 1;
  }

  async getBit(key, offset) {
    const byteIndex = Math.floor(offset / 8);
    const bitIndex = offset % 8;
    return (this.bitfield[byteIndex] & (1 << (7 - bitIndex))) !== 0 ? 1 : 0;
  }

  async bitCount(key) {
    let count = 0;
    for (let i = 0; i < this.bitfield.length; i++) {
      const byte = this.bitfield[i];
      for (let j = 0; j < 8; j++) {
        if ((byte & (1 << j)) !== 0) count++;
      }
    }
    return count;
  }

  getCommandOptions(options) {
    if (options.returnBuffers) {
      return {
        get: async (key) => Buffer.from(this.bitfield),
      };
    }
    return this;
  }

  multi() {
    return new MockTransaction(this);
  }

  subscribe(channel, callback) {
    if (!SHARED_SUBSCRIBERS.has(channel)) {
      SHARED_SUBSCRIBERS.set(channel, []);
    }
    SHARED_SUBSCRIBERS.get(channel).push(callback);
    return this;
  }

  async publish(channel, message) {
    const cbs = SHARED_SUBSCRIBERS.get(channel) || [];
    cbs.forEach((cb) => cb(message, channel));
    return cbs.length;
  }

  on(event, handler) {
    super.on(event, handler);
    return this;
  }
}

class MockTransaction {
  constructor(client) {
    this.client = client;
    this.commands = [];
  }

  incr(key) {
    this.commands.push({ type: 'incr', key });
    return this;
  }

  expire(key, seconds) {
    this.commands.push({ type: 'expire', key, seconds });
    return this;
  }

  async exec() {
    const results = [];
    for (const cmd of this.commands) {
      if (cmd.type === 'incr') {
        results.push(await this.client.incr(cmd.key));
      } else if (cmd.type === 'expire') {
        results.push(await this.client.expire(cmd.key, cmd.seconds));
      }
    }
    return results;
  }
}

module.exports = { MockRedisClient };
