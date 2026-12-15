import { createHash, randomBytes } from 'crypto';

/** Crockford-like alphabet: A–Z and 2–9, no ambiguous I/L/O/0/1. */
const TRACKING_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateTrackingCode(length = 12): string {
  const bytes = randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += TRACKING_ALPHABET[bytes[i]! % TRACKING_ALPHABET.length];
  }
  return code;
}

export function hashTrackingCode(code: string): string {
  return createHash('sha256').update(code.trim().toUpperCase()).digest('hex');
}