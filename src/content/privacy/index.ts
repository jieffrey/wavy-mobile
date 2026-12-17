import { privacyEn } from './en';
import { privacyId } from './id';
import type { PrivacySection } from './types';

export type { PrivacyBlock, PrivacyItem, PrivacySection } from './types';
export { splitBold } from './types';

// Isi sama dengan halaman /privacy di web (wavy-next/src/content/privacy).
export function getPrivacySections(locale: string): PrivacySection[] {
  return locale === 'en' ? privacyEn : privacyId;
}
