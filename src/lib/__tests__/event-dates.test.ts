import { describe, expect, test } from 'bun:test';

import type { Concert } from '@/types/api';

import { groupByDay, monthGrid, splitDuration, todayKey, upcomingEvents, wibDayKey } from '../event-dates';

const concert = (id: number, date: string): Concert => ({
  id,
  title: `Event ${id}`,
  category: 'Konser',
  venue: 'Jakarta',
  date,
  poster_url: null,
  status: 'published',
  artist_name: 'Artis',
  min_price: null,
  remaining: 10,
});

describe('wibDayKey', () => {
  test('tanggal mengikuti WIB, bukan UTC', () => {
    // 2026-12-10 17:30 UTC = 2026-12-11 00:30 WIB
    expect(wibDayKey('2026-12-10T17:30:00Z')).toBe('2026-12-11');
    expect(wibDayKey('2026-12-11T09:00:00+07:00')).toBe('2026-12-11');
  });
  test('nilai kosong / tidak valid = null', () => {
    expect(wibDayKey(null)).toBeNull();
    expect(wibDayKey('bukan tanggal')).toBeNull();
  });
});

describe('upcomingEvents', () => {
  test('buang event sebelum hari ini (WIB) dan urutkan naik; event hari ini tetap tampil', () => {
    const now = Date.parse('2026-12-11T10:00:00+07:00');
    const list = [
      concert(1, '2026-12-20T19:00:00+07:00'),
      concert(2, '2026-12-10T19:00:00+07:00'),
      concert(3, '2026-12-11T08:00:00+07:00'),
    ];
    expect(upcomingEvents(list, now).map((c) => c.id)).toEqual([3, 1]);
    expect(todayKey(now)).toBe('2026-12-11');
  });
});

describe('groupByDay', () => {
  test('event di tanggal yang sama digabung, urutan masukan dipertahankan', () => {
    const groups = groupByDay([
      concert(1, '2026-12-11T09:00:00+07:00'),
      concert(2, '2026-12-11T19:00:00+07:00'),
      concert(3, '2026-12-12T13:00:00+07:00'),
    ]);
    expect(groups.map((g) => [g.key, g.events.map((c) => c.id)])).toEqual([
      ['2026-12-11', [1, 2]],
      ['2026-12-12', [3]],
    ]);
  });
});

describe('monthGrid', () => {
  test('6 minggu, mulai Senin', () => {
    const cells = monthGrid(2026, 9); // Oktober 2026: tanggal 1 = Kamis
    expect(cells).toHaveLength(42);
    expect(cells[0]).toEqual({ year: 2026, month: 8, day: 28, inMonth: false });
    expect(cells[3]).toEqual({ year: 2026, month: 9, day: 1, inMonth: true });
  });
});

describe('splitDuration', () => {
  test('pecah detik ke hari/jam/menit', () => {
    expect(splitDuration(22 * 3600 + 19 * 60 + 5)).toEqual({ d: 0, h: 22, m: 19 });
    expect(splitDuration(3 * 86400 + 60)).toEqual({ d: 3, h: 0, m: 1 });
    expect(splitDuration(-5)).toEqual({ d: 0, h: 0, m: 0 });
  });
});
