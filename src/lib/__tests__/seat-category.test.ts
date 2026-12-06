import { describe, expect, test } from 'bun:test';

import type { TicketCategory } from '@/types/api';

import { isSeatCategory, orderableCategory, resolveWebBase, venueWebUrl } from '../seat-category';

const cat = (id: number, selection_mode?: 'section' | 'seat'): TicketCategory => ({
  id,
  event_id: 1,
  name: `Kategori ${id}`,
  price: 100000,
  quota: 10,
  sold: 0,
  selection_mode,
});

describe('kategori seat di mobile', () => {
  test('hanya selection_mode seat yang dianggap kategori kursi', () => {
    expect(isSeatCategory(cat(1, 'seat'))).toBe(true);
    expect(isSeatCategory(cat(2, 'section'))).toBe(false);
    expect(isSeatCategory(cat(3))).toBe(false); // backend lama tanpa kolom
  });

  test('checkout tidak pernah mengirim kategori seat', () => {
    const list = [cat(1, 'section'), cat(2, 'seat'), cat(3)];
    expect(orderableCategory(list, 1)?.id).toBe(1);
    expect(orderableCategory(list, 3)?.id).toBe(3);
    expect(orderableCategory(list, 2)).toBeNull();
    expect(orderableCategory(list, 99)).toBeNull();
    expect(orderableCategory(list, null)).toBeNull();
  });

  test('URL halaman venue di website', () => {
    expect(venueWebUrl('http://192.168.1.10:3000', 'id', 7)).toBe('http://192.168.1.10:3000/id/concerts/7/venue');
    expect(venueWebUrl('https://wavy.example.com', 'en', '12')).toBe('https://wavy.example.com/en/concerts/12/venue');
    expect(venueWebUrl('', 'id', 7)).toBeNull();
    expect(venueWebUrl('wavy.example.com', 'id', 7)).toBeNull();
    expect(venueWebUrl('https://wavy.example.com', 'id', 'abc')).toBeNull();
  });

  test('base URL web dari config, garis miring akhir dibuang', () => {
    expect(resolveWebBase({ webUrl: 'https://wavy.example.com/' })).toBe('https://wavy.example.com');
    expect(resolveWebBase({ webUrl: '' })).toBe((process.env.EXPO_PUBLIC_WEB_URL ?? '').trim().replace(/\/+$/, ''));
  });
});
