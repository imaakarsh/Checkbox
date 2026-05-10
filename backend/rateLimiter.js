const redisModule = require('./redis');

const MAX_TOGGLES_PER_SECOND = 15;

const checkRateLimit = async (identifier) => {
    const currentSecond = Math.floor(Date.now() / 1000);
    const key = `ratelimit:${identifier}:${currentSecond}`;

    try {
        const [count] = await redisModule.client.multi()
            .incr(key)
            .expire(key, 2)
            .exec();

        if (count > MAX_TOGGLES_PER_SECOND) {
            return false;
        }
        return true;
    } catch (err) {
        console.error('Rate limit error:', err);
        return true; // fail open if redis multi fails
    }
};

module.exports = {
    checkRateLimit
};
