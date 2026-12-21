import { config } from "../infrastructure/env.js";
import { getRedisClient } from "../infrastructure/redis.js";

const ALGORITHM = "HS256";
const TOKEN_TYPE = "JWT";
const ACCESS_TTL_SECONDS = 15 * 60;
const ISSUER = "healthmex";
const AUDIENCE = "healthmex-api";

const WEAK_SECRETS = new Set([
  "change-me-in-production",
  "healthmex-dev-jwt-secret-change-in-production",
  "",
]);

function isWeakSecret(secret: string): boolean {
  if (WEAK_SECRETS.has(secret)) {
    return true;
  }
  if (secret.length < 32) {
    return true;
  }
  return false;
}

function base64urlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    const byte = bytes[i];
    if (byte === undefined) continue;
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64urlDecode(input: string): Uint8Array {
  let base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4 !== 0) {
    base64 += "=";
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function signPayload(payload: object): Promise<string> {
  if (isWeakSecret(config.jwtSecret)) {
    throw new Error("JWT_SECRET is weak or uses a default value. Set a cryptographically random secret of at least 32 characters.");
  }

  const header = { alg: ALGORITHM, typ: TOKEN_TYPE };
  const encodedHeader = base64urlEncode(
    new TextEncoder().encode(JSON.stringify(header)).buffer as ArrayBuffer
  );
  const encodedPayload = base64urlEncode(
    new TextEncoder().encode(JSON.stringify(payload)).buffer as ArrayBuffer
  );
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(config.jwtSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(signingInput)
  );

  return `${signingInput}.${base64urlEncode((signature as ArrayBufferLike) as ArrayBuffer)}`;
}

async function verifyToken(token: string): Promise<{ payload: unknown; valid: boolean }> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return { payload: null, valid: false };
    }

    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    if (!encodedHeader || !encodedPayload || !encodedSignature) {
      return { payload: null, valid: false };
    }

    const signingInput = `${encodedHeader}.${encodedPayload}`;

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(config.jwtSecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const signature = base64urlDecode(encodedSignature);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signature,
      new TextEncoder().encode(signingInput)
    );

    if (!valid) {
      return { payload: null, valid: false };
    }

    const decoded = new TextDecoder().decode(base64urlDecode(encodedPayload));
    const payload = JSON.parse(decoded);

    if (payload.typ !== TOKEN_TYPE) {
      return { payload: null, valid: false };
    }

    return { payload, valid: true };
  } catch {
    return { payload: null, valid: false };
  }
}

export interface JWTPayload {
  sub: string;
  email: string;
  orgIds: string[];
  roleIds: string[];
  exp: number;
  iat: number;
  jti: string;
  iss: string;
  aud: string;
  typ: string;
}

function generateJti(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return base64urlEncode(array.buffer as ArrayBuffer);
}

export async function generateAccessToken(
  userId: string,
  email: string,
  orgIds: string[],
  roleIds: string[],
  ttlSeconds: number = ACCESS_TTL_SECONDS
): Promise<{ token: string; jti: string; expiresAt: number }> {
  const now = Math.floor(Date.now() / 1000);
  const jti = generateJti();
  const payload: JWTPayload = {
    sub: userId,
    email,
    orgIds,
    roleIds,
    exp: now + ttlSeconds,
    iat: now,
    jti,
    iss: ISSUER,
    aud: AUDIENCE,
    typ: TOKEN_TYPE,
  };
  const token = await signPayload(payload);
  return { token, jti, expiresAt: now + ttlSeconds };
}

const REVOKED_PREFIX = "revoked:";

export async function revokeToken(jti: string, ttlSeconds: number): Promise<void> {
  const redis = getRedisClient();
  await redis.setex(`${REVOKED_PREFIX}${jti}`, ttlSeconds, "1");
}

export async function isTokenRevoked(jti: string): Promise<boolean> {
  const redis = getRedisClient();
  const result = await redis.get(`${REVOKED_PREFIX}${jti}`);
  return result === "1";
}

export async function validateAccessToken(
  token: string
): Promise<JWTPayload | null> {
  const result = await verifyToken(token);
  if (!result.valid || !result.payload) {
    return null;
  }
  const payload = result.payload as JWTPayload;
  if (payload.iss !== ISSUER) {
    return null;
  }
  if (payload.aud !== AUDIENCE) {
    return null;
  }
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
    return null;
  }
  if (!payload.jti) {
    return null;
  }
  try {
    const revoked = await isTokenRevoked(payload.jti);
    if (revoked) {
      return null;
    }
  } catch {
    return null;
  }
  return payload;
}

export function extractBearerToken(authorization: string | undefined): string | null {
  if (!authorization) {
    return null;
  }
  const match = authorization.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return null;
  }
  return match[1] ?? null;
}
