// Verifikasi QR tiket OFFLINE (PLAN-v3 §4, §7.1): hanya public key Ed25519 dari server (manifest / GET
// /tickets/public-key); private key tidak pernah ada di HP. Format = wavy-backend src/utils/ticket-signing.ts:
//   "WV1.<payload base64url>.<signature base64url>", payload = { k: kid, t: kode tiket, e: event_id },
//   signature = Ed25519 atas byte UTF-8 "WV1.<payload base64url>".
// Modul ini murni (tanpa React Native) supaya bisa diuji dengan node --test.
import * as ed from '@noble/ed25519';
import { sha512 } from '@noble/hashes/sha2.js';

// @noble/ed25519 v3 butuh sha512 dari luar; verifikasi tidak memakai angka acak, jadi tanpa polyfill getRandomValues.
ed.hashes.sha512 = sha512;

export const QR_PREFIX = 'WV1';
export type PublicKey = { kid: string; alg: 'Ed25519'; public_key: string };
export type QrPayload = { k: string; t: string; e: number };
export type QrCheck =
  | { ok: true; payload: QrPayload }
  | { ok: false; reason: 'format' | 'unknown_key' | 'signature' };

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LOOKUP: Record<string, number> = Object.fromEntries([...B64].map((c, i) => [c, i]));

/** base64url (tanpa padding) -> byte. Melempar bila ada karakter di luar alfabet. */
export function base64UrlToBytes(input: string): Uint8Array {
  const s = input.replace(/=+$/, '');
  const out: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of s) {
    const v = LOOKUP[ch];
    if (v === undefined) throw new Error('invalid base64url');
    buffer = (buffer << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 0xff);
    }
  }
  return Uint8Array.from(out);
}

const utf8 = (s: string) => new TextEncoder().encode(s);
const fromUtf8 = (b: Uint8Array) => new TextDecoder().decode(b);

export function isQrToken(text: string) {
  return text.trim().startsWith(`${QR_PREFIX}.`);
}

export function verifyQr(token: string, keys: PublicKey[]): QrCheck {
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts[0] !== QR_PREFIX) return { ok: false, reason: 'format' };
  let payload: QrPayload;
  let sig: Uint8Array;
  try {
    payload = JSON.parse(fromUtf8(base64UrlToBytes(parts[1])));
    sig = base64UrlToBytes(parts[2]);
  } catch {
    return { ok: false, reason: 'format' };
  }
  if (typeof payload?.k !== 'string' || typeof payload.t !== 'string' || !Number.isInteger(payload.e))
    return { ok: false, reason: 'format' };
  const key = keys.find((k) => k.kid === payload.k);
  if (!key) return { ok: false, reason: 'unknown_key' };
  let valid = false;
  try {
    valid = ed.verify(sig, utf8(`${parts[0]}.${parts[1]}`), base64UrlToBytes(key.public_key));
  } catch {
    valid = false;
  }
  return valid ? { ok: true, payload } : { ok: false, reason: 'signature' };
}

/** Kode tiket dari Input kode: huruf besar, tanpa spasi/tanda hubung. */
export const normalizeCode = (raw: string) => raw.toUpperCase().replace(/[\s-]/g, '');
export const isTicketCode = (code: string) => /^[0-9A-Z]{12}$/.test(code);
