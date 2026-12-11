// Ukuran & jarak Beranda disalin dari video referensi (videoo-home.mp4, frame 384 x 832) lalu diskalakan
// ke layar HP: ukuran elemen ikut lebar layar (s = lebar / 384), jarak vertikal ikut tinggi layar
// (v = tinggi / 832). Murni (tanpa React Native) supaya bisa dites untuk beberapa ukuran HP.

const REF_W = 384;
const REF_H = 832;
const clamp = (min: number, value: number, max: number) => Math.min(max, Math.max(min, value));

export interface HomeLayout {
  /** lebar & tinggi kartu poster (205 x 280 di referensi) */
  card: number;
  posterHeight: number;
  /** jarak antar pusat kartu carousel */
  item: number;
  /** jarak header → atas poster (87 di referensi; padding carousel 16 sudah dikurangi) */
  gapTop: number;
  /** bawah poster → judul (42) */
  gapTitle: number;
  /** bawah judul → indikator (48) */
  gapDots: number;
  /** indikator → petunjuk (76) */
  gapHint: number;
  /** petunjuk → pil (15) */
  gapPill: number;
  titleSize: number;
  titleLineHeight: number;
  dotActive: number;
  dotInactive: number;
  dotGap: number;
  hintSize: number;
  pillWidth: number;
  pillHeight: number;
  pillTextSize: number;
  pillIconSize: number;
}

export function homeLayout(width: number, height: number): HomeLayout {
  const s = width / REF_W;
  const v = clamp(0.6, height / REF_H, 1.2);
  // HP pendek: kartu ikut mengecil supaya susunan tetap muat
  const cardScale = Math.min(s, Math.max(0.7, height / REF_H));
  const card = Math.round(Math.min(205 * cardScale, 400));
  const titleSize = Math.round(19 * s);
  return {
    card,
    posterHeight: Math.round(card * (280 / 205)),
    // celah antara kartu tengah dan titik terdekat kartu tetangga (yang diputar & dimiringkan)
    item: Math.round(card + width * 0.1),
    gapTop: Math.max(8, Math.round(87 * v) - 16),
    gapTitle: Math.max(10, Math.round(42 * v) - 16),
    gapDots: Math.round(clamp(16, 48 * v, 64)),
    gapHint: Math.round(clamp(28, 76 * v, 96)),
    gapPill: Math.round(clamp(8, 15 * v, 18)),
    titleSize,
    titleLineHeight: Math.round(28 * s),
    dotActive: Math.round(8 * s),
    dotInactive: Math.round(6 * s),
    dotGap: Math.round(6 * s),
    hintSize: Math.round(13 * s),
    pillWidth: Math.round(Math.min(232 * s, width - 32)),
    pillHeight: Math.round(40 * s),
    pillTextSize: Math.round(13 * s),
    pillIconSize: Math.round(18 * s),
  };
}
