
"use strict";
const { jwtVerify } = require("jose");
const config = require("../config.js");

// ─── Secret Initialization ────────────────────────────────────────────────────
const raw = config.jwt?.secret;

if (!raw || raw.length < 32) {
  throw new Error(
    "[auth] FATAL: config.jwt.secret is missing or too short (minimum 32 characters). " +
    "The gateway cannot start without a valid secret."
  );
}

const JWT_SECRET = new TextEncoder().encode(raw);

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extracts the Bearer token from the Authorization header.
 */
const extractBearerToken = (req) => {
  const header = req.headers["authorization"];

  if (!header || !header.startsWith("Bearer ")) return null;

  const token = header.slice(7).trim(); // "Bearer ".length === 7
  return token.length > 0 ? token : null;
};

/**
 * Sends a standardized 401 Unauthorized response and stops the chain.
 */
const rejectUnauthorized = (res, reason, detail) => {
  return res.status(401).json({
    error: "Unauthorized",
    code: reason,
    ...(detail && { detail }),
  });
};

// ─── Jose Error Mapper ────────────────────────────────────────────────────────
const resolveJoseErrorCode = (err) => {
  switch (err.code) {
    case "ERR_JWT_EXPIRED": return "TOKEN_EXPIRED";
    case "ERR_JWS_INVALID":
    case "ERR_JWT_INVALID": return "TOKEN_INVALID";
    case "ERR_JWS_SIGNATURE_VERIFICATION_FAILED": return "TOKEN_SIGNATURE_INVALID";
    case "ERR_JWT_CLAIM_VALIDATION_FAILED": return "TOKEN_CLAIM_INVALID";
    default: return "TOKEN_VERIFICATION_FAILED";
  }
};

// ─── Middleware ───────────────────────────────────────────────────────────────

const verifyJWT = async (req, res) => {
  // 1. Extract token
  const token = extractBearerToken(req);

  if (!token) {
    return rejectUnauthorized(res, "MISSING_TOKEN", "Authorization header is required (Bearer <token>).");
  }
  // 2. Verify signature + expiry
  let payload;
  try {
    ({ payload } = await jwtVerify(token, JWT_SECRET, {}));
  } catch (err) {
    const code = resolveJoseErrorCode(err);
    req.log?.warn?.(`[auth] JWT verification failed — ${code}: ${err.message}`);
    return rejectUnauthorized(res, code);
  }
  // 3. Attach decoded identity to the request object
  req.user = {
    userId: payload.userId,
    email: payload.email,
  };

};



module.exports = { verifyJWT };
