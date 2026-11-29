// Keputusan scan di gate (PLAN-v3 §7.1 langkah 2): VALID / SUDAH DIPAKAI / TIDAK VALID, sepenuhnya dari data lokal.
// Murni (tanpa React Native / SQLite) supaya bisa diuji dengan node --test.
import { isQrToken, isTicketCode, normalizeCode, verifyQr, type PublicKey } from './qr';

export type LocalTicket = {
  id: number;
  code: string;
  category: string;
  owner_name: string;
  /** scanned = sudah masuk (dari server atau scan sebelumnya di HP ini) */
  status: 'valid' | 'scanned';
  scanned_at: string | null;
};

export type InvalidReason = 'format' | 'signature' | 'unknown_key' | 'wrong_event' | 'not_in_manifest' | 'event_ended';

export type ScanDecision =
  | { result: 'valid'; code: string; ticket: LocalTicket }
  | { result: 'used'; code: string; ticket: LocalTicket }
  | { result: 'invalid'; code: string | null; reason: InvalidReason };

export function decideScan(input: {
  text: string;
  /** "qr" = dari kamera, "code" = Input kode */
  kind: 'qr' | 'code';
  eventId: number;
  keys: PublicKey[];
  /** event dianggap selesai 24 jam setelah mulai (ends_at dari server) */
  endsAt: string | null;
  now: number;
  lookup: (code: string) => LocalTicket | null;
}): ScanDecision {
  let code: string;
  if (input.kind === 'qr' || isQrToken(input.text)) {
    const check = verifyQr(input.text, input.keys);
    if (!check.ok) return { result: 'invalid', code: null, reason: check.reason };
    if (check.payload.e !== input.eventId) return { result: 'invalid', code: check.payload.t, reason: 'wrong_event' };
    code = check.payload.t;
  } else {
    code = normalizeCode(input.text);
    if (!isTicketCode(code)) return { result: 'invalid', code: null, reason: 'format' };
  }
  if (input.endsAt && input.now > new Date(input.endsAt).getTime()) return { result: 'invalid', code, reason: 'event_ended' };
  const ticket = input.lookup(code);
  // tanda tangan sah tapi tidak ada di manifest = refund / dibatalkan / data belum diperbarui
  if (!ticket) return { result: 'invalid', code, reason: 'not_in_manifest' };
  if (ticket.status === 'scanned') return { result: 'used', code, ticket };
  return { result: 'valid', code, ticket };
}

/** Selisih jam server - jam HP dari satu request (titik tengah request), dalam ms. */
export function clockOffset(serverTimeIso: string, sentAt: number, receivedAt: number): number {
  return new Date(serverTimeIso).getTime() - Math.round((sentAt + receivedAt) / 2);
}
