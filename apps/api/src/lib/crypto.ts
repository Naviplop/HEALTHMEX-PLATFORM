import { ValidationError } from "../lib/error.js";

const CURP_ENC_KEY_NAME = "CURP_ENCRYPTION_KEY";
const CURP_HMAC_KEY_NAME = "CURP_HMAC_KEY";

function getBase64Key(envName: string): Uint8Array {
  const value = process.env[envName];
  if (!value) {
    throw new ValidationError(
      `Missing required environment variable: ${envName}. Configure it in .env.`,
    );
  }
  let decoded: Uint8Array;
  try {
    decoded = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
  } catch {
    throw new ValidationError(
      `Invalid base64 in environment variable: ${envName}.`,
    );
  }
  if (decoded.length !== 32) {
    throw new ValidationError(
      `Environment variable ${envName} must decode to exactly 32 bytes (got ${decoded.length}).`,
    );
  }
  return decoded;
}

let encKeyPromise: Promise<any> | null = null;
let hmacKeyPromise: Promise<any> | null = null;

function getEncryptionKey(): Promise<any> {
  if (!encKeyPromise) {
    const keyBytes = getBase64Key(CURP_ENC_KEY_NAME);
    encKeyPromise = crypto.subtle.importKey(
      "raw",
      keyBytes,
      { name: "AES-GCM" },
      false,
      ["encrypt", "decrypt"],
    );
  }
  return encKeyPromise;
}

function getHmacKey(): Promise<any> {
  if (!hmacKeyPromise) {
    const keyBytes = getBase64Key(CURP_HMAC_KEY_NAME);
    hmacKeyPromise = crypto.subtle.importKey(
      "raw",
      keyBytes,
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign", "verify"],
    );
  }
  return hmacKeyPromise;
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

export interface EncryptedCurp {
  ciphertext: string;
  iv: string;
  authTag: string;
}

export async function encryptCurp(
  value: string,
): Promise<EncryptedCurp> {
  const key = await getEncryptionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(value);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded,
  );
  const result = ciphertext as ArrayBuffer;
  const ctBytes = new Uint8Array(result);
  const authTag = ctBytes.slice(-16);
  const ctBody = ctBytes.slice(0, -16);
  return {
    ciphertext: base64urlEncode(ctBody.buffer as ArrayBuffer),
    iv: base64urlEncode(iv.buffer as ArrayBuffer),
    authTag: base64urlEncode(authTag.buffer as ArrayBuffer),
  };
}

export async function decryptCurp(
  ciphertext: string,
  iv: string,
  authTag: string,
): Promise<string> {
  const key = await getEncryptionKey();
  const ctBytes = base64urlDecode(ciphertext);
  const ivBytes = base64urlDecode(iv);
  const tagBytes = base64urlDecode(authTag);
  const combined = new Uint8Array(ctBytes.length + tagBytes.length);
  combined.set(ctBytes);
  combined.set(tagBytes, ctBytes.length);
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: ivBytes },
    key,
    combined,
  );
  return new TextDecoder().decode(decrypted as ArrayBuffer);
}

export async function computeCurpHmac(
  value: string,
  organizationId: string,
): Promise<string> {
  const key = await getHmacKey();
  const message = `${organizationId}:${value}`;
  const encoded = new TextEncoder().encode(message);
  const signature = await crypto.subtle.sign("HMAC", key, encoded);
  return base64urlEncode(signature as ArrayBuffer);
}

export async function validateCurpKeys(): Promise<void> {
  await getEncryptionKey();
  await getHmacKey();
}
