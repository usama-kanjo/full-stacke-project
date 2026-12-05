import { Buffer } from "node:buffer";
import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";

const CODE_LENGTH = 6;

/**
 * Generates a cryptographically secure numeric code.
 * Leading zeros are preserved ("004821").
 */
export const generateSecureCode = (length: number = CODE_LENGTH): string => {
  const max = 10 ** length;
  return randomInt(0, max).toString().padStart(length, "0");
};

/**
 * Hashes a code before storing it in the database.
 * Uses HMAC so leaked hashes cannot be brute-forced without the server secret.
 */
export const hashCode = (code: string): string => {
  const pepper = process.env.JWT_SECRET;
  if (!pepper) {
    throw new Error("JWT_SECRET is required to hash verification codes");
  }
  return createHmac("sha256", pepper).update(code).digest("hex");
};

/**
 * Compares an incoming code with a stored hash in constant time.
 */
export const verifyCodeHash = (
  code: string,
  storedHash: string | null,
): boolean => {
  if (!storedHash) {
    return false;
  }
  const incoming = Buffer.from(hashCode(code), "hex");
  const stored = Buffer.from(storedHash, "hex");
  return incoming.length === stored.length && timingSafeEqual(incoming, stored);
};

/**
 * Hashes a refresh token before storing it in the database.
 * These tokens are long random strings, so a plain SHA-256 digest is enough.
 */
export const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");
