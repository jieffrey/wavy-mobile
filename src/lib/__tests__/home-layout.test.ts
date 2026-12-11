import { describe, expect, test } from 'bun:test';

import { homeLayout } from '../home-layout';

// Ukuran layar HP yang dicek (dp): iPhone 12–16 (390x844), iPhone 16 Pro (402x874), Pro Max (430x932),
// plus layar pendek (375x667) untuk memastikan poster mengecil.
const SCREENS = [
  { w: 390, h: 844 },
  { w: 402, h: 874 },
  { w: 430, h: 932 },
];

// perkiraan lebar teks Poppins: rata-rata ±0,56 em (regular/medium), ±0,62 em (bold)
const textWidth = (chars: number, size: number, bold = false) => chars * size * (bold ? 0.62 : 0.56);

// tinggi semua bagian kolom Beranda (sama dengan susunan di (tabs)/index.tsx), dengan judul 2 baris
function columnHeight(w: number, h: number) {
  const l = homeLayout(w, h);
  const gap = (f: number, min: number, max: number) => Math.min(max, Math.max(min, h * f));
  const safeArea = 47 + 34;
  const header = 64;
  return (
    safeArea +
    header +
    gap(0.02, 8, 28) + // ruang atas
    16 * 2 + l.posterHeight + // carousel + padding
    gap(0.014, 8, 16) + l.titleLineHeight * 2 +
    gap(0.022, 14, 24) + 12 + // indikator
    gap(0.045, 24, 48) + l.hintSize * 1.4 + gap(0.016, 10, 16) + l.pillHeight +
    gap(0.02, 12, 24) // ruang bawah
  );
}

describe('homeLayout', () => {
  for (const { w, h } of SCREENS) {
    test(`${w}x${h}: ukuran sesuai spesifikasi dan tidak melebihi layar`, () => {
      const l = homeLayout(w, h);
      // poster 54–56% lebar layar, maks 400
      expect(l.card / w).toBeGreaterThanOrEqual(0.54);
      expect(l.card / w).toBeLessThanOrEqual(0.56);
      // judul 30–34, petunjuk 17–19, label pil 17–18, angka pil 18–20
      expect(l.titleSize).toBeGreaterThanOrEqual(30);
      expect(l.titleSize).toBeLessThanOrEqual(34);
      expect(l.hintSize).toBeGreaterThanOrEqual(17);
      expect(l.hintSize).toBeLessThanOrEqual(19);
      expect(l.pillLabelSize).toBeGreaterThanOrEqual(17);
      expect(l.pillLabelSize).toBeLessThanOrEqual(18);
      expect(l.pillValueSize).toBeGreaterThanOrEqual(18);
      expect(l.pillValueSize).toBeLessThanOrEqual(20);
      // teks sekunder tidak lebih besar dari judul
      expect(l.hintSize).toBeLessThan(l.titleSize);
      // pil tidak melebihi lebar layar
      expect(l.pillWidth).toBeLessThan(w);
      // seluruh kolom (judul 2 baris) muat dalam tinggi layar tanpa scroll
      expect(columnHeight(w, h)).toBeLessThanOrEqual(h);
    });

    test(`${w}x${h}: isi pil hitung mundur muat (label boleh mengecil sampai 75%)`, () => {
      const l = homeLayout(w, h);
      const inner = l.pillWidth - 18 * 2;
      const value = textWidth('0h 22j 19m'.length, l.pillValueSize, true);
      const label = textWidth('Event dimulai dalam'.length, l.pillLabelSize) * 0.75;
      expect(label + value + 24 + 10 * 2).toBeLessThanOrEqual(inner);
    });
  }

  test('layar pendek: poster mengecil, tidak di bawah batas minimum', () => {
    const tall = homeLayout(375, 844);
    const short = homeLayout(375, 667);
    expect(short.card).toBeLessThan(tall.card);
    expect(short.card).toBeGreaterThanOrEqual(170);
  });

  test('tablet / layar lebar: poster maksimal 400', () => {
    expect(homeLayout(1024, 1366).card).toBeLessThanOrEqual(400);
  });
});
