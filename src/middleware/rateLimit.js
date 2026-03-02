const Redis = require('ioredis');
const config = require('../config.js');

const redis = new Redis(config.redis);

async function rateLimit(request, response) {
  const key = `rate:${request.ip}`;
  const count = await redis.incr(key);

  if (count === 1) {
    await redis.expire(key, 60);
  }

  if (count > 100) {
    return response.status(429).json({ error: 'Too many requests' });
  }
}

module.exports = { rateLimit };