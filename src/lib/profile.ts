import { t, type MessageKey } from '@/i18n';

// Helper data profil (Detail Akun & Edit Profil): tanggal lahir, nomor telepon internasional, negara.

/** '2009-01-20' -> { y: 2009, m: 1, d: 20 } (tanpa Date supaya tidak bergeser zona waktu) */
export function parseYmd(ymd: string | null | undefined): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd ?? '');
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

export const toYmd = (y: number, m: number, d: number) =>
  `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export const monthName = (m: number) => t(`Months.m${m}` as MessageKey);

export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Detail Akun: "20 January 2009" / "20 Januari 2009" */
export function formatBirthDate(ymd: string | null | undefined): string | null {
  const p = parseYmd(ymd);
  return p ? `${p.d} ${monthName(p.m)} ${p.y}` : null;
}

/** Edit Profil: "20-January-2009" */
export function formatBirthDateDashed(ymd: string | null | undefined): string | null {
  const p = parseYmd(ymd);
  return p ? `${p.d}-${monthName(p.m)}-${p.y}` : null;
}

export interface Country {
  iso: string;
  dial: string;
  flag: string;
}

// Indonesia default (pertama). Kode dial lebih panjang dicek dulu saat memecah nomor tersimpan.
export const COUNTRIES: Country[] = [
  { iso: 'ID', dial: '62', flag: '🇮🇩' },
  { iso: 'MY', dial: '60', flag: '🇲🇾' },
  { iso: 'SG', dial: '65', flag: '🇸🇬' },
  { iso: 'TH', dial: '66', flag: '🇹🇭' },
  { iso: 'PH', dial: '63', flag: '🇵🇭' },
  { iso: 'VN', dial: '84', flag: '🇻🇳' },
  { iso: 'AU', dial: '61', flag: '🇦🇺' },
  { iso: 'JP', dial: '81', flag: '🇯🇵' },
  { iso: 'KR', dial: '82', flag: '🇰🇷' },
  { iso: 'CN', dial: '86', flag: '🇨🇳' },
  { iso: 'IN', dial: '91', flag: '🇮🇳' },
  { iso: 'SA', dial: '966', flag: '🇸🇦' },
  { iso: 'AE', dial: '971', flag: '🇦🇪' },
  { iso: 'GB', dial: '44', flag: '🇬🇧' },
  { iso: 'US', dial: '1', flag: '🇺🇸' },
];
export const DEFAULT_COUNTRY = COUNTRIES[0];

export const countryName = (c: Country) => t(`Countries.${c.iso}` as MessageKey);

/**
 * Nomor tersimpan -> negara + nomor nasional. Format lama yang ada di data: "628xxx" (checkout),
 * "+62 812-xxx", "08xxx" (dianggap Indonesia).
 */
export function splitPhone(raw: string | null | undefined): { country: Country; national: string } {
  const digits = (raw ?? '').replace(/[^\d+]/g, '');
  if (!digits) return { country: DEFAULT_COUNTRY, national: '' };
  if (digits.startsWith('0')) return { country: DEFAULT_COUNTRY, national: digits.replace(/^0+/, '') };
  const plain = digits.replace(/^\+/, '');
  const byLength = [...COUNTRIES].sort((a, b) => b.dial.length - a.dial.length);
  const country = byLength.find((c) => plain.startsWith(c.dial));
  if (!country) return { country: DEFAULT_COUNTRY, national: plain };
  return { country, national: plain.slice(country.dial.length) };
}

/** nomor nasional tanpa 0 di depan, hanya digit */
export const cleanNational = (national: string) => national.replace(/\D/g, '').replace(/^0+/, '');

/** E.164 tanpa "+" (sama dengan normalisasi checkout backend: 628xxxxxxxxx) */
export const joinPhone = (country: Country, national: string) => `${country.dial}${cleanNational(national)}`;

/** Tampilan: "+6287780088943" */
export function formatPhone(raw: string | null | undefined): string | null {
  const { country, national } = splitPhone(raw);
  return national ? `+${country.dial}${national}` : null;
}

/** total digit E.164 maksimal 15; nomor nasional minimal 6 digit */
export const isValidNational = (country: Country, national: string) => {
  const n = cleanNational(national);
  return n.length >= 6 && country.dial.length + n.length <= 15;
};
