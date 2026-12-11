import type { Concert } from '@/types/api';

// Tanggal event selalu dihitung di WIB (sama dengan formatDate), supaya event jam 00:30 WIB
// tidak jatuh ke tanggal sebelumnya di HP yang zona waktunya berbeda.
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/** 'YYYY-MM-DD' tanggal WIB dari ISO; null kalau tidak valid. */
export function wibDayKey(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  if (!Number.isFinite(ms)) return null;
  return new Date(ms + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

/** Hari ini (WIB) sebagai 'YYYY-MM-DD'. */
export function todayKey(now = Date.now()): string {
  return new Date(now + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

/** Kunci hari untuk tanggal kalender (tahun, bulan 0-11, tanggal). */
export function dayKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Event mendatang (mulai hari ini WIB), urut tanggal naik. */
export function upcomingEvents(list: Concert[], now = Date.now()): Concert[] {
  const today = todayKey(now);
  return list
    .filter((c) => {
      const key = wibDayKey(c.date);
      return key !== null && key >= today;
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

/** Kelompokkan per tanggal WIB, urutan mengikuti daftar masukan. */
export function groupByDay(list: Concert[]): { key: string; events: Concert[] }[] {
  const groups = new Map<string, Concert[]>();
  for (const c of list) {
    const key = wibDayKey(c.date);
    if (!key) continue;
    const bucket = groups.get(key);
    if (bucket) bucket.push(c);
    else groups.set(key, [c]);
  }
  return [...groups.entries()].map(([key, events]) => ({ key, events }));
}

/** Sel kalender bulanan, minggu mulai Senin: 6 baris x 7 kolom (termasuk tanggal bulan sebelum/berikutnya). */
export function monthGrid(year: number, month: number): { year: number; month: number; day: number; inMonth: boolean }[] {
  const first = new Date(Date.UTC(year, month, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Senin = 0
  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(Date.UTC(year, month, 1 - lead + i));
    cells.push({ year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate(), inMonth: d.getUTCMonth() === month });
  }
  return cells;
}

/** Sisa waktu dalam hari/jam/menit. */
export function splitDuration(seconds: number): { d: number; h: number; m: number } {
  const s = Math.max(0, Math.floor(seconds));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60) };
}
