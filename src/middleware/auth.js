/**
 * @file auth.js
 * @description JWT authentication middleware for the API Gateway (HyperExpress).
 *
 * Flow:
 *  1. Extracts the Bearer token from the Authorization header
 *  2. Verifies the token signature and expiry using jose (HS256)
 *  3. Attaches the decoded payload to `req.user`
 *  4. Forwards the verified identity to downstream microservices
 *     via trusted internal headers (X-User-Id, X-User-Email)
 *     so microservices never need to re-verify the JWT themselves.
 *
 * Usage:
 *   app.any('/baseapp/api/v1/*', verifyJWT, (req, res) => {
 *     proxyRequest(req, res, config.services.base);
 *   });
 */

"use strict";

const { jwtVerify } = require("jose");
const config = require("../config.js");

// ─── Secret Initialization ────────────────────────────────────────────────────
// Encode once at module load — not on every request.
// Fails fast at startup if JWT_SECRET is missing or too weak.

const raw = config.jwt?.secret;

if (!raw || raw.length < 32) {
  throw new Error(
    "[auth] FATAL: config.jwt.secret is missing or too short (minimum 32 characters). " +
    "The gateway cannot start without a valid secret."
  );
}

const JWT_SECRET = new TextEncoder().encode(raw);

// ─── Optional JWT verification options ───────────────────────────────────────
// issuer / audience are only enforced if defined in config.
// They must match what was set during token generation (token.helper.js).

// const jwtOptions = {};
// if (config.jwt?.issuer)   jwtOptions.issuer   = config.jwt.issuer;
// if (config.jwt?.audience) jwtOptions.audience = config.jwt.audience;
// if (config.jwt?.algorithms) jwtOptions.algorithms = config.jwt.algorithms;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extracts the Bearer token from the Authorization header.
 * Returns null if the header is absent or malformed.
 * @param {import('hyper-express').Request} req
 * @returns {string|null}
 */
const extractBearerToken = (req) => {
  const header = req.headers["authorization"];
  console.log('header : ', header);

  if (!header || !header.startsWith("Bearer ")) return null;

  const token = header.slice(7).trim(); // "Bearer ".length === 7
  return token.length > 0 ? token : null;
};

/**
 * Sends a standardized 401 Unauthorized response and stops the chain.
 * @param {import('hyper-express').Response} res
 * @param {string} reason - Machine-readable error code
 * @param {string} [detail] - Optional human-readable detail (non-sensitive)
 */
const rejectUnauthorized = (res, reason, detail) => {
  return res.status(401).json({
    error:   "Unauthorized",
    code:    reason,
    ...(detail && { detail }),
  });
};

// ─── Middleware ───────────────────────────────────────────────────────────────

/**
 * HyperExpress-compatible JWT authentication middleware.
 *
 * On success  → attaches `req.user` (decoded payload) and calls `next()`.
 * On failure  → responds with 401 and short-circuits the chain.
 *
 * @param {import('hyper-express').Request}  req
 * @param {import('hyper-express').Response} res
 * @param {Function} next
 */
const verifyJWT = async (req, res, next) => {
  // 1. Extract token
  const token = extractBearerToken(req);
  console.log('token : ', token);

  if (!token) {
    return rejectUnauthorized(res, "MISSING_TOKEN", "Authorization header is required (Bearer <token>).");
  }

  // 2. Verify signature + expiry
  let payload;
  try {
    // ({ payload } = await jwtVerify(token, JWT_SECRET, jwtOptions));
    ({ payload } = await jwtVerify(token, config.jwt.secret, {}));
  } catch (err) {
    // jose throws typed errors — map them to clear codes without leaking internals
    const code = resolveJoseErrorCode(err);

    req.log?.warn?.(`[auth] JWT verification failed — ${code}: ${err.message}`);

    return rejectUnauthorized(res, code);
  }

  // 3. Attach decoded identity to the request object
  // req.user = payload;  
  req.user = {
    userId: payload.userId,
    email:  payload.email,
  };


  return next();
};

// ─── Jose Error Mapper ────────────────────────────────────────────────────────

/**
 * Maps jose error codes to machine-readable strings.
 * Avoids leaking internal error messages to the client.
 * @param {Error} err
 * @returns {string}
 */
const resolveJoseErrorCode = (err) => {
  switch (err.code) {
    case "ERR_JWT_EXPIRED":              return "TOKEN_EXPIRED";
    case "ERR_JWS_INVALID":
    case "ERR_JWT_INVALID":              return "TOKEN_INVALID";
    case "ERR_JWS_SIGNATURE_VERIFICATION_FAILED": return "TOKEN_SIGNATURE_INVALID";
    case "ERR_JWT_CLAIM_VALIDATION_FAILED":       return "TOKEN_CLAIM_INVALID";
    default:                             return "TOKEN_VERIFICATION_FAILED";
  }
};

module.exports = { verifyJWT };
