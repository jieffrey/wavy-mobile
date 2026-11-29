// Penyimpanan offline mode staff (expo-sqlite), PLAN-v3 §7 & §7.3.
//   manifests        : satu baris per event yang datanya diunduh (versi, waktu unduh, selisih jam, public key)
//   manifest_tickets : data minimum tiket (id, kode, kategori, nama pemilik, status scan) — TANPA email/telepon/NIK
//   scans            : riwayat & antrean sinkron. Tidak menyimpan nama pemilik, supaya tetap boleh disimpan
//                      setelah manifest dihapus (event selesai / staff dinonaktifkan) sampai berhasil terkirim.
//   meta             : device_id
import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';

import type { LocalTicket } from './decide';
import type { PublicKey } from './qr';

export type ManifestMeta = {
  event_id: number;
  title: string;
  date: string;
  venue: string;
  ends_at: string;
  version: string;
  downloaded_at: number;
  offset_ms: number;
  keys: PublicKey[];
  ticket_count: number;
};

export type ScanRow = {
  client_scan_id: string;
  event_id: number;
  ticket_code: string | null;
  scanned_at: string;
  local_result: 'valid' | 'used' | 'invalid';
  local_reason: string | null;
  /** null = belum dikirim (hanya scan VALID yang masuk antrean) */
  synced_at: number | null;
  server_status: 'accepted' | 'rejected' | null;
  server_reason: string | null;
  // dari manifest bila masih ada (bukan kolom tabel scans)
  owner_name?: string | null;
  category?: string | null;
  event_title?: string | null;
};

export type ManifestResponse = {
  event: { id: number; title: string; date: string; venue: string; ends_at: string };
  version: string;
  server_time: string;
  keys: PublicKey[];
  tickets: { id: number; code: string; category: string; owner_name: string; status: 'valid' | 'scanned'; scanned_at: string | null }[];
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function db(): Promise<SQLite.SQLiteDatabase> {
  dbPromise ??= (async () => {
    const conn = await SQLite.openDatabaseAsync('wavy-staff.db');
    await conn.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS manifests (
        event_id INTEGER PRIMARY KEY NOT NULL,
        title TEXT NOT NULL, date TEXT NOT NULL, venue TEXT NOT NULL, ends_at TEXT NOT NULL,
        version TEXT NOT NULL, downloaded_at INTEGER NOT NULL, offset_ms INTEGER NOT NULL, keys_json TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS manifest_tickets (
        event_id INTEGER NOT NULL, code TEXT NOT NULL, ticket_id INTEGER NOT NULL,
        category TEXT NOT NULL, owner_name TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('valid', 'scanned')), scanned_at TEXT,
        PRIMARY KEY (event_id, code)
      );
      CREATE TABLE IF NOT EXISTS scans (
        client_scan_id TEXT PRIMARY KEY NOT NULL,
        event_id INTEGER NOT NULL, ticket_code TEXT, scanned_at TEXT NOT NULL,
        local_result TEXT NOT NULL CHECK (local_result IN ('valid', 'used', 'invalid')), local_reason TEXT,
        synced_at INTEGER, server_status TEXT, server_reason TEXT,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_scans_pending ON scans (synced_at, local_result);
    `);
    return conn;
  })();
  return dbPromise;
}

export async function deviceId(): Promise<string> {
  const conn = await db();
  const row = await conn.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', 'device_id');
  if (row) return row.value;
  const id = `m-${Crypto.randomUUID().slice(0, 18)}`;
  await conn.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', 'device_id', id);
  return id;
}

type ManifestRow = Omit<ManifestMeta, 'keys' | 'ticket_count'> & { keys_json: string; ticket_count: number };

export async function getManifest(eventId: number): Promise<ManifestMeta | null> {
  const conn = await db();
  const row = await conn.getFirstAsync<ManifestRow>(
    `SELECT m.*, (SELECT COUNT(*) FROM manifest_tickets t WHERE t.event_id = m.event_id) AS ticket_count
     FROM manifests m WHERE m.event_id = ?`,
    eventId
  );
  if (!row) return null;
  const { keys_json, ...rest } = row;
  return { ...rest, keys: JSON.parse(keys_json) as PublicKey[] };
}

/**
 * Simpan manifest penuh (mengganti yang lama). Tiket yang sudah VALID di HP ini tetapi belum tersinkron
 * tetap ditandai "scanned" supaya tidak bisa masuk dua kali sebelum server tahu.
 */
export async function saveManifest(m: ManifestResponse, offsetMs: number) {
  const conn = await db();
  await conn.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync('DELETE FROM manifest_tickets WHERE event_id = ?', m.event.id);
    await tx.runAsync(
      `INSERT OR REPLACE INTO manifests (event_id, title, date, venue, ends_at, version, downloaded_at, offset_ms, keys_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      m.event.id,
      m.event.title,
      m.event.date,
      m.event.venue,
      m.event.ends_at,
      m.version,
      Date.now(),
      offsetMs,
      JSON.stringify(m.keys)
    );
    for (const t of m.tickets) {
      await tx.runAsync(
        `INSERT INTO manifest_tickets (event_id, code, ticket_id, category, owner_name, status, scanned_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        m.event.id,
        t.code,
        t.id,
        t.category,
        t.owner_name,
        t.status,
        t.scanned_at
      );
    }
    await tx.runAsync(
      `UPDATE manifest_tickets SET status = 'scanned',
         scanned_at = COALESCE(scanned_at, (SELECT s.scanned_at FROM scans s WHERE s.ticket_code = manifest_tickets.code
                                            AND s.event_id = manifest_tickets.event_id AND s.local_result = 'valid' LIMIT 1))
       WHERE event_id = ? AND code IN (SELECT ticket_code FROM scans WHERE event_id = ? AND local_result = 'valid' AND synced_at IS NULL)`,
      m.event.id,
      m.event.id
    );
  });
}

export async function findTicket(eventId: number, code: string): Promise<LocalTicket | null> {
  const conn = await db();
  return conn.getFirstAsync<LocalTicket>(
    `SELECT ticket_id AS id, code, category, owner_name, status, scanned_at FROM manifest_tickets WHERE event_id = ? AND code = ?`,
    eventId,
    code
  );
}

/** Catat hasil scan; VALID = tiket ditandai terpakai di HP ini + masuk antrean sinkron (satu transaksi). */
export async function recordScan(row: Omit<ScanRow, 'synced_at' | 'server_status' | 'server_reason'>) {
  const conn = await db();
  await conn.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync(
      `INSERT INTO scans (client_scan_id, event_id, ticket_code, scanned_at, local_result, local_reason, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      row.client_scan_id,
      row.event_id,
      row.ticket_code,
      row.scanned_at,
      row.local_result,
      row.local_reason,
      Date.now()
    );
    if (row.local_result === 'valid' && row.ticket_code)
      await tx.runAsync(
        `UPDATE manifest_tickets SET status = 'scanned', scanned_at = ? WHERE event_id = ? AND code = ?`,
        row.scanned_at,
        row.event_id,
        row.ticket_code
      );
  });
}

export async function pendingScans(limit = 500): Promise<ScanRow[]> {
  const conn = await db();
  return conn.getAllAsync<ScanRow>(
    `SELECT * FROM scans WHERE local_result = 'valid' AND synced_at IS NULL ORDER BY created_at LIMIT ?`,
    limit
  );
}

export async function pendingCount(eventId?: number): Promise<number> {
  const conn = await db();
  const row = await conn.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM scans WHERE local_result = 'valid' AND synced_at IS NULL ${eventId ? 'AND event_id = ?' : ''}`,
    ...(eventId ? [eventId] : [])
  );
  return row?.n ?? 0;
}

export async function markSynced(results: { client_scan_id: string; status: 'accepted' | 'rejected'; reason?: string }[]) {
  const conn = await db();
  await conn.withExclusiveTransactionAsync(async (tx) => {
    for (const r of results) {
      await tx.runAsync(
        `UPDATE scans SET synced_at = ?, server_status = ?, server_reason = ? WHERE client_scan_id = ?`,
        Date.now(),
        r.status,
        r.reason ?? null,
        r.client_scan_id
      );
    }
  });
}

/** Riwayat scan terbaru; nama pemilik & kategori diambil dari manifest bila masih ada. */
export async function scanHistory(limit = 200, eventId?: number): Promise<ScanRow[]> {
  const conn = await db();
  return conn.getAllAsync<ScanRow>(
    `SELECT s.*, t.owner_name, t.category, m.title AS event_title
     FROM scans s
     LEFT JOIN manifest_tickets t ON t.event_id = s.event_id AND t.code = s.ticket_code
     LEFT JOIN manifests m ON m.event_id = s.event_id
     ${eventId ? 'WHERE s.event_id = ?' : ''}
     ORDER BY s.created_at DESC LIMIT ?`,
    ...(eventId ? [eventId, limit] : [limit])
  );
}

export async function localStats(eventId: number) {
  const conn = await db();
  const row = await conn.getFirstAsync<{ total: number; scanned: number }>(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'scanned' THEN 1 ELSE 0 END) AS scanned FROM manifest_tickets WHERE event_id = ?`,
    eventId
  );
  const mine = await conn.getFirstAsync<{ n: number }>(
    `SELECT COUNT(*) AS n FROM scans WHERE event_id = ? AND local_result = 'valid'`,
    eventId
  );
  return { total: row?.total ?? 0, scanned: row?.scanned ?? 0, mine: mine?.n ?? 0 };
}

/** Hapus data tiket (nama pemilik) untuk event yang sudah selesai (ends_at = date + 24 jam). Antrean tetap. */
export async function purgeEndedManifests(now = Date.now()) {
  const conn = await db();
  const ended = await conn.getAllAsync<{ event_id: number; ends_at: string }>('SELECT event_id, ends_at FROM manifests');
  for (const m of ended) {
    if (new Date(m.ends_at).getTime() < now) {
      await conn.runAsync('DELETE FROM manifest_tickets WHERE event_id = ?', m.event_id);
      await conn.runAsync('DELETE FROM manifests WHERE event_id = ?', m.event_id);
    }
  }
}

/** Staff dinonaktifkan: buang manifest (data pribadi), simpan antrean untuk disinkron dengan token sync. */
export async function wipeManifests() {
  const conn = await db();
  await conn.execAsync('DELETE FROM manifest_tickets; DELETE FROM manifests;');
}

/** Keluar: semua data lokal mode staff dihapus (termasuk antrean — sudah diperingatkan). */
export async function wipeAll() {
  const conn = await db();
  await conn.execAsync('DELETE FROM manifest_tickets; DELETE FROM manifests; DELETE FROM scans;');
}
