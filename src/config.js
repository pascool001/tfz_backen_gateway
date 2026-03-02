module.exports = {
  port: process.env.GATEWAY_PORT,

  services: {
    base: process.env.BASE_APP_DOMAIN,
    base_root_api_prefix: process.env.BASE_APP_ROOT_API_PREFIX,
    payment: process.env.PAYMENT_DOMAIN,
    payment_root_api_prefix: process.env.PAYMENT_ROOT_API_PREFIX,
    notify: process.env.NOTIFY_DOMAIN,
    notify_root_api_prefix: process.env.NOTIFY_ROOT_API_PREFIX
  },

  jwt: {
    issuer: 'fintech-app',
    audience: 'fintech-client',
    secret: process.env.JWT_SECRET
  },

  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT
  },

  internal_key: process.env.INTERNAL_KEY
}