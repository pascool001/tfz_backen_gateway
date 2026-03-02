const { jwtVerify } = require('jose');
const config = require('../config.js');

const secret = new TextEncoder().encode(config.jwt.secret);

async function verifyJWT(request, response) {
  try {
    const header = request.headers.authorization;
    if (!header) throw new Error('Missing token');
    const token = header.split(' ')[1];
    const { payload } = await jwtVerify(token, secret, {
      issuer: config.jwt.issuer,
      audience: config.jwt.audience
    });
    request.user = payload;
  } catch (err) {
    return response.status(401).json({ error: 'Unauthorized' });
  }
}

module.exports = { verifyJWT };