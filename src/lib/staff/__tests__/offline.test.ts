// Uji logika scan offline tanpa HP: `npm run test:staff` (memakai bun test).
// QR dibuat dengan node:crypto persis seperti wavy-backend (src/utils/ticket-signing.ts), lalu diverifikasi
// dengan @noble/ed25519 seperti di app — memastikan dua implementasi cocok.
import { describe, expect, test } from 'bun:test';
import { createPrivateKey, generateKeyPairSync, sign } from 'node:crypto';

import { clockOffset, decideScan, type LocalTicket } from '../decide';
import { base64UrlToBytes, verifyQr, type PublicKey } from '../qr';

const { privateKey } = generateKeyPairSync('ed25519');
const pub = (privateKey.export({ format: 'jwk' }) as { x: string }).x;
const KEYS: PublicKey[] = [{ kid: 'k1', alg: 'Ed25519', public_key: pub }];

function signQr(code: string, eventId: number, kid = 'k1', key = privateKey) {
  const head = `WV1.${Buffer.from(JSON.stringify({ k: kid, t: code, e: eventId })).toString('base64url')}`;
  return `${head}.${sign(null, Buffer.from(head), key).toString('base64url')}`;
}

const ticket = (over: Partial<LocalTicket> = {}): LocalTicket => ({
  id: 1,
  code: 'ABCDEFGH2345',
  category: 'Festival',
  owner_name: 'Rina',
  status: 'valid',
  scanned_at: null,
  ...over,
});

const base = { eventId: 7, keys: KEYS, endsAt: new Date(Date.now() + 3600_000).toISOString(), now: Date.now() };

describe('verifyQr (Ed25519, kompatibel dengan backend)', () => {
  test('QR dari backend lolos; payload terbaca', () => {
    expect(verifyQr(signQr('ABCDEFGH2345', 7), KEYS)).toEqual({ ok: true, payload: { k: 'k1', t: 'ABCDEFGH2345', e: 7 } });
  });

  test('payload diubah, kid tak dikenal, kunci lain, format rusak -> ditolak', () => {
    const qr = signQr('ABCDEFGH2345', 7);
    const [h, , s] = qr.split('.');
    const forged = Buffer.from(JSON.stringify({ k: 'k1', t: 'ZZZZZZZZ2345', e: 7 })).toString('base64url');
    expect(verifyQr(`${h}.${forged}.${s}`, KEYS)).toEqual({ ok: false, reason: 'signature' });
    expect(verifyQr(signQr('ABCDEFGH2345', 7, 'lain'), KEYS)).toEqual({ ok: false, reason: 'unknown_key' });
    const other = generateKeyPairSync('ed25519').privateKey;
    expect(verifyQr(signQr('ABCDEFGH2345', 7, 'k1', other), KEYS)).toEqual({ ok: false, reason: 'signature' });
    expect(verifyQr('eyJhbGciOiJIUzI1NiJ9.e30.x', KEYS)).toEqual({ ok: false, reason: 'format' });
    expect(verifyQr('WV1.@@@.###', KEYS)).toEqual({ ok: false, reason: 'format' });
  });

  test('base64url decoder sama dengan Buffer', () => {
    const raw = Buffer.from('halo wavy — Ed25519 ✓');
    expect(Buffer.from(base64UrlToBytes(raw.toString('base64url'))).equals(raw)).toBe(true);
  });

  test('kunci PEM backend juga cocok (createPrivateKey dari DER base64)', () => {
    const der = privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64');
    const again = createPrivateKey({ key: Buffer.from(der, 'base64'), format: 'der', type: 'pkcs8' });
    expect(verifyQr(signQr('ABCDEFGH2345', 7, 'k1', again), KEYS).ok).toBe(true);
  });
});

describe('decideScan', () => {
  test('VALID lalu SUDAH DIPAKAI', () => {
    const qr = signQr('ABCDEFGH2345', 7);
    expect(decideScan({ ...base, text: qr, kind: 'qr', lookup: () => ticket() }).result).toBe('valid');
    const used = decideScan({ ...base, text: qr, kind: 'qr', lookup: () => ticket({ status: 'scanned', scanned_at: '2026-11-29T10:00:00Z' }) });
    expect(used).toMatchObject({ result: 'used', code: 'ABCDEFGH2345' });
  });

  test('TIDAK VALID: event lain, tidak ada di manifest (refund), event selesai, kode salah format', () => {
    expect(decideScan({ ...base, text: signQr('ABCDEFGH2345', 8), kind: 'qr', lookup: () => ticket() })).toMatchObject({
      result: 'invalid',
      reason: 'wrong_event',
    });
    expect(decideScan({ ...base, text: signQr('ABCDEFGH2345', 7), kind: 'qr', lookup: () => null })).toMatchObject({
      result: 'invalid',
      reason: 'not_in_manifest',
    });
    expect(
      decideScan({ ...base, endsAt: new Date(Date.now() - 1000).toISOString(), text: signQr('ABCDEFGH2345', 7), kind: 'qr', lookup: () => ticket() })
    ).toMatchObject({ result: 'invalid', reason: 'event_ended' });
    expect(decideScan({ ...base, text: 'abc', kind: 'code', lookup: () => ticket() })).toMatchObject({ result: 'invalid', reason: 'format' });
  });

  test('Input kode: huruf kecil & spasi dinormalisasi, tanpa tanda tangan', () => {
    let asked = '';
    const d = decideScan({ ...base, text: 'abcd efgh-2345', kind: 'code', lookup: (c) => ((asked = c), ticket()) });
    expect(asked).toBe('ABCDEFGH2345');
    expect(d.result).toBe('valid');
  });

  test('QR ditempel di Input kode tetap diverifikasi', () => {
    const d = decideScan({ ...base, text: signQr('ABCDEFGH2345', 7), kind: 'code', lookup: () => ticket() });
    expect(d.result).toBe('valid');
  });

  test('clockOffset memakai titik tengah request', () => {
    expect(clockOffset(new Date(10_500).toISOString(), 1000, 2000)).toBe(9000);
  });
});
