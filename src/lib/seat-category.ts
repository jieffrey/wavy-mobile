import type { TicketCategory } from '@/types/api';

// Kategori bertipe seat (pilih kursi bernomor, backend migration 009) belum didukung di mobile:
// ditampilkan nonaktif dengan tautan ke peta kursi di website, dan checkout mobile tidak pernah mengirimnya
// (backend juga menolak order kategori seat tanpa kursi yang ditahan: SEATS_REQUIRED).

export const isSeatCategory = (c: Pick<TicketCategory, 'selection_mode'>) => c.selection_mode === 'seat';

/**
 * Base URL website (app.config.js extra.webUrl dari EXPO_PUBLIC_WEB_URL); '' bila tidak diisi.
 * `extra` diberikan pemanggil (Constants.expoConfig.extra) supaya modul ini tetap murni & bisa dites tanpa React Native.
 */
export function resolveWebBase(extra: unknown): string {
  const fromConfig = (extra as { webUrl?: unknown } | undefined)?.webUrl;
  const raw = typeof fromConfig === 'string' && fromConfig ? fromConfig : (process.env.EXPO_PUBLIC_WEB_URL ?? '');
  return raw.trim().replace(/\/+$/, '');
}

/** Halaman venue (peta kursi) event di website; null bila base URL tidak valid. */
export function venueWebUrl(base: string, locale: 'id' | 'en', eventId: number | string): string | null {
  if (!/^https?:\/\/[^/\s]+/i.test(base)) return null;
  const id = Number(eventId);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return `${base}/${locale}/concerts/${id}/venue`;
}

/**
 * Penjaga sebelum POST /orders: kategori yang dipilih harus ada dan bukan kategori seat.
 * Mengembalikan kategori bila boleh dikirim, null bila tidak.
 */
export function orderableCategory(categories: TicketCategory[], id: number | null): TicketCategory | null {
  const cat = categories.find((c) => c.id === id);
  return cat && !isSeatCategory(cat) ? cat : null;
}
