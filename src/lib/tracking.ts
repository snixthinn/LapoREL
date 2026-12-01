import { createHash, timingSafeEqual } from "node:crypto";

const TOKEN_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Generates an 8-character tracking access token formatted as XXXX-XXXX. */
export function generateTrackingToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const raw = Array.from(bytes, (b) => TOKEN_CHARS[b % TOKEN_CHARS.length]).join("");
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

/** Normalizes user-entered tracking tokens by stripping whitespace/hyphens and uppercasing. */
export function normalizeTrackingToken(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Computes a SHA-256 hex digest of a normalized tracking token for safe persistence. */
export function hashTrackingToken(token: string): string {
  return createHash("sha256").update(normalizeTrackingToken(token)).digest("hex");
}

/** Verifies a candidate tracking token against a stored SHA-256 hex digest in constant time. */
export function verifyTrackingToken(candidate: string, expectedHash: string | null | undefined): boolean {
  if (!expectedHash) return false;
  const normalized = normalizeTrackingToken(candidate);
  if (normalized.length < 8) return false;
  const actualBuf = Buffer.from(hashTrackingToken(normalized), "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}
