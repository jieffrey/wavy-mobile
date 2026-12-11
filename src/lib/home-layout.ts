// Ukuran tampilan Beranda dihitung dari ukuran layar (murni, tanpa React Native, supaya bisa dites
// untuk beberapa lebar/tinggi HP). Semua angka dalam dp.

const clamp = (min: number, value: number, max: number) => Math.min(max, Math.max(min, value));

/** Rasio kotak poster (tinggi / lebar). Poster dipas ke dalam kotak ini tanpa dipotong. */
export const POSTER_BOX_RATIO = 1.42;

/** Tinggi semua elemen selain poster (header, safe area, judul 2 baris, indikator, petunjuk, pil, jarak). */
const NON_POSTER_HEIGHT = 485;

export interface HomeLayout {
  /** lebar kotak poster tengah (55% layar, maks 400, mengecil di HP pendek) */
  card: number;
  /** tinggi kotak poster */
  posterHeight: number;
  /** jarak antar pusat kartu carousel */
  item: number;
  titleSize: number;
  titleLineHeight: number;
  hintSize: number;
  pillWidth: number;
  pillHeight: number;
  pillLabelSize: number;
  pillValueSize: number;
}

export function homeLayout(width: number, height: number): HomeLayout {
  const byWidth = Math.min(width * 0.55, 400);
  const byHeight = Math.max(170, (height - NON_POSTER_HEIGHT) / POSTER_BOX_RATIO);
  const card = Math.round(Math.min(byWidth, byHeight));
  const titleSize = Math.round(clamp(26, width * 0.08, 34));
  return {
    card,
    posterHeight: Math.round(card * POSTER_BOX_RATIO),
    // celah antara kartu tengah dan titik terdekat kartu tetangga (yang diputar & dimiringkan)
    item: Math.round(card + width * 0.1),
    titleSize,
    titleLineHeight: Math.round(titleSize * 1.35),
    hintSize: Math.round(clamp(16, width * 0.045, 19)),
    pillWidth: Math.round(width * 0.86),
    pillHeight: 66,
    pillLabelSize: Math.round(clamp(15, width * 0.043, 18)),
    pillValueSize: Math.round(clamp(17, width * 0.048, 20)),
  };
}
