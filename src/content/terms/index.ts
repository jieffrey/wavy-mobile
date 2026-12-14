import type { Locale } from '@/i18n';

import { termsEn } from './en';
import { termsId } from './id';
import { parseTerms, type TermsPart } from './parse';

export type { TermsBlock, TermsListItem, TermsPart, TermsSection } from './parse';

// Isi Syarat dan Ketentuan sama dengan web (wavy-next/src/content/terms) — ubah keduanya bersamaan.
// Teks panjang ini di luar kamus i18n; bahasanya tetap mengikuti locale aplikasi.
const parsed: Record<Locale, TermsPart[]> = { id: parseTerms(termsId), en: parseTerms(termsEn) };

export function getTermsParts(locale: Locale): TermsPart[] {
  return parsed[locale];
}
