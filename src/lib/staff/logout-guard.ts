import { pendingCount } from './db';

// Jumlah scan VALID yang belum tersinkron (peringatan sebelum keluar: data lokal dihapus saat logout).
export async function pendingScanCount(): Promise<number> {
  return pendingCount().catch(() => 0);
}
