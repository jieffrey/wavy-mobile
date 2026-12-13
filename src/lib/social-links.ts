import * as Linking from 'expo-linking';

// Akun media sosial resmi Wavy, diisi lewat .env (EXPO_PUBLIC_INSTAGRAM_URL, EXPO_PUBLIC_TIKTOK_URL, EXPO_PUBLIC_X_URL).
// Yang kosong / bukan URL http(s) tidak ditampilkan: tidak ada link palsu. process.env harus ditulis lengkap
// supaya Expo bisa menyisipkan nilainya saat bundling.
export type SocialPlatform = 'instagram' | 'tiktok' | 'x';

const valid = (url: string | undefined) => (url && /^https?:\/\/[^/\s]+/i.test(url.trim()) ? url.trim() : null);

const URLS: Record<SocialPlatform, string | null> = {
  instagram: valid(process.env.EXPO_PUBLIC_INSTAGRAM_URL),
  tiktok: valid(process.env.EXPO_PUBLIC_TIKTOK_URL),
  x: valid(process.env.EXPO_PUBLIC_X_URL),
};

/** platform yang URL-nya tersedia, urut Instagram → TikTok → X */
export function socialLinks(): { platform: SocialPlatform; url: string }[] {
  return (['instagram', 'tiktok', 'x'] as const).flatMap((platform) => {
    const url = URLS[platform];
    return url ? [{ platform, url }] : [];
  });
}

export function openSocial(url: string) {
  Linking.openURL(url).catch(() => {});
}
