import { staffGet } from './api';
import { saveManifest, type ManifestResponse } from './db';
import { clockOffset } from './decide';

/**
 * Unduh manifest penuh event (data minimum tiket + public key) lalu simpan ke SQLite.
 * Selisih jam HP terhadap server diukur di sini dan dipakai untuk waktu scan offline (PLAN-v3 §7.1 langkah 1).
 */
export async function downloadManifest(eventId: number) {
  const sentAt = Date.now();
  const m = await staffGet<ManifestResponse>(`/staff/events/${eventId}/manifest`);
  const offset = clockOffset(m.server_time, sentAt, Date.now());
  await saveManifest(m, offset);
  return { count: m.tickets.length, offset };
}

/** Selisih jam > 1 jam ditandai di layar (jam HP kemungkinan salah). */
export const OFFSET_WARN_MS = 60 * 60 * 1000;
