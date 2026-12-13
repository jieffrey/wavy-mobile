import Constants from 'expo-constants';
import * as Linking from 'expo-linking';

// Customer Service / chat bantuan Wavy belum punya backend. Begitu ada (mis. halaman chat, WhatsApp
// bisnis, atau widget CS), isi EXPO_PUBLIC_SUPPORT_URL: tombol "Ask Wavy" dan "Hubungi Customer Service"
// di Pusat Bantuan langsung membukanya. Selama kosong, app jujur menampilkan bahwa fiturnya belum tersedia.
export function supportUrl(): string | null {
  const extra = Constants.expoConfig?.extra as { supportUrl?: unknown } | undefined;
  const raw = typeof extra?.supportUrl === 'string' && extra.supportUrl ? extra.supportUrl : (process.env.EXPO_PUBLIC_SUPPORT_URL ?? '');
  const url = raw.trim();
  return /^(https?:\/\/[^/\s]+|mailto:|whatsapp:)/i.test(url) ? url : null;
}

export function openSupport() {
  const url = supportUrl();
  if (url) Linking.openURL(url).catch(() => {});
}
