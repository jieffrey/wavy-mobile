// Ukuran tampilan Beranda dihitung dari ukuran layar (murni, tanpa React Native, supaya bisa dites
// untuk beberapa lebar/tinggi HP). Semua angka dalam dp.
//
// Komposisi: kartu poster PORTRAIT ±3:4 (210 x 285 di layar 390), judul 25-28 bold tepat di bawahnya,
// indikator, lalu area info (petunjuk + pil hitung mundur 80% lebar x 60).

const clamp = (min: number, value: number, max: number) => Math.min(max, Math.max(min, value));

/** Rasio kartu poster (tinggi / lebar): 285 / 210. */
export const POSTER_BOX_RATIO = 285 / 210;

/** Tinggi minimum semua elemen selain poster (header, safe area, judul 2 baris, indikator, area info, jarak). */
const NON_POSTER_HEIGHT = 470;

export interface HomeLayout {
  /** lebar kartu poster tengah (±54% layar; mengecil hanya di HP yang sangat pendek) */
  card: number;
  /** tinggi kartu poster */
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
  const byWidth = Math.min(width * 0.54, 400);
  const byHeight = Math.max(170, (height - NON_POSTER_HEIGHT) / POSTER_BOX_RATIO);
  const card = Math.round(Math.min(byWidth, byHeight));
  const titleSize = Math.round(clamp(25, width * 0.067, 28));
  return {
    card,
    posterHeight: Math.round(card * POSTER_BOX_RATIO),
    // celah antara kartu tengah dan titik terdekat kartu tetangga (yang diputar & dimiringkan)
    item: Math.round(card + width * 0.1),
    titleSize,
    titleLineHeight: Math.round(titleSize * 1.3),
    hintSize: Math.round(clamp(16, width * 0.043, 18)),
    pillWidth: Math.round(width * 0.8),
    pillHeight: 60,
    pillLabelSize: 15,
    pillValueSize: Math.round(clamp(16, width * 0.041, 18)),
  };
}
