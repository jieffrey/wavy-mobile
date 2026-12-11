import Constants from 'expo-constants';
import * as Linking from 'expo-linking';

import { getLocale } from '@/i18n';
import { resolveWebBase } from '@/lib/seat-category';

// Halaman informasi (bantuan, tentang, syarat, privasi) ada di website Wavy, bukan di app.
// Tanpa EXPO_PUBLIC_WEB_URL yang valid, baris menu yang membukanya tidak ditampilkan.
export type WebPage = '/how-to-buy' | '/about' | '/terms' | '/privacy';

export function webPageUrl(page: WebPage): string | null {
  const base = resolveWebBase(Constants.expoConfig?.extra);
  if (!/^https?:\/\/[^/\s]+/i.test(base)) return null;
  return `${base}/${getLocale()}${page}`;
}

export function openWebPage(page: WebPage) {
  const url = webPageUrl(page);
  if (url) Linking.openURL(url).catch(() => {});
}
