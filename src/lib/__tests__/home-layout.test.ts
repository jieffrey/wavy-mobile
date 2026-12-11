import { describe, expect, test } from 'bun:test';

import { homeLayout } from '../home-layout';

// Ukuran layar HP yang dicek (dp): 390x844, 402x874, 430x932.
const SCREENS = [
  { w: 390, h: 844 },
  { w: 402, h: 874 },
  { w: 430, h: 932 },
];

// perkiraan lebar teks Poppins: rata-rata ±0,56 em (regular/medium), ±0,62 em (bold)
const textWidth = (chars: number, size: number, bold = false) => chars * size * (bold ? 0.62 : 0.56);

/**
 * Tinggi kolom Beranda dengan pengisi di nilai minimum (susunan sama dengan (tabs)/index.tsx),
 * judul 2 baris. Mengembalikan juga posisi atas poster untuk memastikan poster ada di bagian atas-tengah.
 */
function column(w: number, h: number) {
  const l = homeLayout(w, h);
  const safeTop = 47;
  const header = 64;
  const posterTop = safeTop + header + 8 + 16; // pengisi atas minimum + padding carousel
  const total =
    posterTop +
    l.posterHeight + 16 +
    4 + l.titleLineHeight * 2 +
    18 + 12 + // indikator
    28 + // pengisi tengah minimum
    l.hintSize * 1.4 + 12 + l.pillHeight +
    16 + 34; // pengisi bawah minimum + safe area bawah
  return { total, posterTop };
}

describe('homeLayout', () => {
  test('390 lebar: kartu poster portrait ±210 x 285', () => {
    const l = homeLayout(390, 844);
    expect(Math.abs(l.card - 210)).toBeLessThanOrEqual(2);
    expect(Math.abs(l.posterHeight - 285)).toBeLessThanOrEqual(3);
    expect(l.posterHeight).toBeGreaterThan(l.card); // portrait
  });

  for (const { w, h } of SCREENS) {
    test(`${w}x${h}: ukuran sesuai spesifikasi`, () => {
      const l = homeLayout(w, h);
      // kartu ±54% lebar, rasio ±3:4
      expect(l.card / w).toBeGreaterThanOrEqual(0.53);
      expect(l.card / w).toBeLessThanOrEqual(0.55);
      expect(l.posterHeight / l.card).toBeGreaterThan(1.3);
      expect(l.posterHeight / l.card).toBeLessThan(1.4);
      // judul 25-28, line-height ±1,3; petunjuk 16-18
      expect(l.titleSize).toBeGreaterThanOrEqual(25);
      expect(l.titleSize).toBeLessThanOrEqual(28);
      expect(l.titleLineHeight / l.titleSize).toBeCloseTo(1.3, 1);
      expect(l.hintSize).toBeGreaterThanOrEqual(16);
      expect(l.hintSize).toBeLessThanOrEqual(18);
      expect(l.hintSize).toBeLessThan(l.titleSize);
      // pil 80% lebar x 60
      expect(l.pillWidth / w).toBeCloseTo(0.8, 2);
      expect(l.pillHeight).toBe(60);
    });

    test(`${w}x${h}: muat tanpa scroll, poster di bagian atas-tengah`, () => {
      const { total, posterTop } = column(w, h);
      expect(total).toBeLessThanOrEqual(h);
      expect(posterTop / h).toBeLessThan(0.25);
    });

    test(`${w}x${h}: isi pil hitung mundur muat dalam satu baris`, () => {
      const l = homeLayout(w, h);
      const inner = l.pillWidth - 14 * 2;
      const value = textWidth('0h 22j 19m'.length, l.pillValueSize, true);
      // label boleh mengecil sampai 80% (adjustsFontSizeToFit)
      const label = textWidth('Event dimulai dalam'.length, l.pillLabelSize) * 0.8;
      expect(label + value + 22 + 8 * 2).toBeLessThanOrEqual(inner);
    });
  }

  test('layar pendek: poster mengecil tapi tetap portrait', () => {
    const short = homeLayout(375, 667);
    expect(short.card).toBeGreaterThanOrEqual(170);
    expect(short.posterHeight).toBeGreaterThan(short.card);
  });
});
