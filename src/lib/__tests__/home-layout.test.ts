import { describe, expect, test } from 'bun:test';

import { homeLayout } from '../home-layout';

// Ukuran layar HP yang dicek (dp).
const SCREENS = [
  { w: 390, h: 844 },
  { w: 402, h: 874 },
  { w: 430, h: 932 },
];

// perkiraan lebar teks Poppins: ±0,56 em (regular), ±0,6 em (semibold)
const textWidth = (text: string, size: number, semibold = false) => text.length * size * (semibold ? 0.6 : 0.56);

/** Posisi vertikal tiap bagian (susunan sama dengan (tabs)/index.tsx). */
function positions(w: number, h: number) {
  const l = homeLayout(w, h);
  const top = 47 + 56; // safe area atas + header
  const posterTop = top + l.gapTop + 16;
  const posterBottom = posterTop + l.posterHeight;
  const titleTop = posterBottom + 16 + l.gapTitle;
  const dotsTop = titleTop + l.titleLineHeight * 2 + l.gapDots;
  const hintTop = dotsTop + l.dotActive + 4 + l.gapBase + l.baseHeight + l.gapHint;
  const pillTop = hintTop + l.hintSize * 1.4 + l.gapPill;
  const pillBottom = pillTop + l.pillHeight;
  return { posterTop, posterBottom, titleTop, dotsTop, hintTop, pillTop, pillBottom };
}

describe('homeLayout (skala video referensi 384 x 832)', () => {
  test('frame referensi: posisi sama dengan video', () => {
    const p = positions(384, 832);
    // atas poster y≈190, bawah ≈470, judul ≈512, pil ≈737-776 (toleransi beberapa dp)
    expect(Math.abs(p.posterTop - 190)).toBeLessThanOrEqual(6);
    expect(Math.abs(p.posterBottom - 470)).toBeLessThanOrEqual(6);
    expect(Math.abs(p.titleTop - 512)).toBeLessThanOrEqual(6);
    expect(Math.abs(p.pillTop - 737)).toBeLessThanOrEqual(12);
    expect(Math.abs(p.pillBottom - 776)).toBeLessThanOrEqual(12);
  });

  for (const { w, h } of SCREENS) {
    test(`${w}x${h}: proporsi seperti referensi dan muat di layar`, () => {
      const l = homeLayout(w, h);
      const p = positions(w, h);
      expect(l.card / w).toBeCloseTo(205 / 384, 1); // poster ±53% lebar
      expect(l.posterHeight / l.card).toBeCloseTo(280 / 205, 1); // portrait
      expect(p.posterTop / h).toBeCloseTo(190 / 832, 1); // poster di bagian atas-tengah
      expect(p.pillBottom + 34).toBeLessThanOrEqual(h); // pil + safe area bawah muat
    });

    test(`${w}x${h}: isi pil hitung mundur muat dalam lebar layar`, () => {
      const l = homeLayout(w, h);
      const content =
        textWidth('Event dimulai dalam', l.pillTextSize) +
        textWidth('0h : 22j : 19m', l.pillTextSize, true) +
        l.pillIconSize + 6 * 2 + 12 * 2;
      expect(content).toBeLessThanOrEqual(w - 32);
    });
  }

  test('layar pendek: poster mengecil tapi tetap portrait', () => {
    const short = homeLayout(375, 667);
    expect(short.card).toBeLessThan(homeLayout(375, 844).card);
    expect(short.posterHeight).toBeGreaterThan(short.card);
  });
});
