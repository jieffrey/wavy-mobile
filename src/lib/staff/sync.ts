// Sinkron hasil scan offline ke server (PLAN-v3 §7.1 langkah 3–4). Server idempoten berdasarkan client_scan_id
// dan memutuskan first-scan-wins; HP hanya mengirim antrean lalu menarik manifest terbaru supaya scan dari
// perangkat lain ikut terlihat.
import { staffPost } from './api';
import { db, deviceId, markSynced, pendingScans } from './db';
import { downloadManifest } from './manifest';

type SyncResult = { client_scan_id: string; status: 'accepted' | 'rejected'; reason?: string };
type SyncResponse = { server_time: string; inactive: boolean; results: SyncResult[] };

export type SyncSummary = { sent: number; accepted: number; rejected: number; refreshed: number };

let inFlight: Promise<SyncSummary> | null = null;

/** Kirim seluruh antrean (per batch 500), lalu perbarui manifest event yang tersimpan (kecuali staff nonaktif). */
export function syncNow(opts: { refreshManifests: boolean }): Promise<SyncSummary> {
  inFlight ??= (async () => {
    const summary: SyncSummary = { sent: 0, accepted: 0, rejected: 0, refreshed: 0 };
    const device = await deviceId();
    let inactive = false;
    for (;;) {
      const batch = await pendingScans(500);
      if (!batch.length) break;
      const res = await staffPost<SyncResponse>('/staff/sync', {
        device_id: device,
        scans: batch.map((s) => ({
          client_scan_id: s.client_scan_id,
          ticket_code: s.ticket_code ?? '',
          event_id: s.event_id,
          scanned_at: s.scanned_at,
        })),
      });
      inactive = res.inactive;
      await markSynced(res.results);
      summary.sent += batch.length;
      summary.accepted += res.results.filter((r) => r.status === 'accepted').length;
      summary.rejected += res.results.filter((r) => r.status === 'rejected').length;
      if (batch.length < 500) break;
    }
    if (opts.refreshManifests && !inactive) {
      const conn = await db();
      const events = await conn.getAllAsync<{ event_id: number }>('SELECT event_id FROM manifests');
      for (const e of events) {
        await downloadManifest(e.event_id);
        summary.refreshed++;
      }
    }
    return summary;
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}
