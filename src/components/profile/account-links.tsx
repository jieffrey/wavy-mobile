import { ChevronRight, FileText, Info, Languages, MessageCircleQuestion, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { LanguageSheet } from '@/components/profile/language-sheet';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { openWebPage, webPageUrl, type WebPage } from '@/lib/web-links';
import { colors } from '@/theme/tokens';

export function AccountRow({
  icon: Icon,
  iconNode,
  label,
  detail,
  onPress,
  divider = true,
}: {
  icon?: LucideIcon;
  /** ikon non-lucide (mis. logo Wavy) */
  iconNode?: ReactNode;
  label: string;
  detail?: string;
  onPress?: () => void;
  /** garis pemisah di bawah baris (baris terakhir sebelum pemisah section boleh tanpa garis) */
  divider?: boolean;
}) {
  // Baris selebar layar seperti referensi: tinggi tetap 64, margin kiri-kanan 16, ikon/teks/chevron di tengah
  // vertikal; garis pemisah mengikuti area menu (di dalam margin), bukan kartu terpisah.
  return (
    <View>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        disabled={!onPress}
        onPress={onPress}
        className="h-16 flex-row items-center gap-4 px-4 active:bg-muted">
        {iconNode ?? (Icon ? <Icon color={colors.info} size={24} strokeWidth={1.7} /> : null)}
        <Text className="flex-1 font-sans-medium text-[15px] leading-5 text-foreground" numberOfLines={1}>
          {label}
        </Text>
        {detail ? <Text className="text-xs text-muted-foreground">{detail}</Text> : null}
        {onPress ? <ChevronRight color={colors.foreground} size={20} strokeWidth={1.8} /> : null}
      </Pressable>
      {divider ? <View className="mx-4 h-px bg-border" /> : null}
    </View>
  );
}

/** Privasi membuka website (disembunyikan tanpa EXPO_PUBLIC_WEB_URL); Tentang Wavy & Syarat dan Ketentuan layar di app. */
function WebRow({ page, icon, label }: { page: WebPage; icon: LucideIcon; label: string }) {
  if (!webPageUrl(page)) return null;
  return <AccountRow icon={icon} label={label} onPress={() => openWebPage(page)} />;
}

/** Bahasa + Pusat Bantuan (baris atas akun tamu). */
export function AccountPreferences() {
  const [languageOpen, setLanguageOpen] = useState(false);
  return (
    <View>
      <AccountRow icon={Languages} label={t('Menu.language')} onPress={() => setLanguageOpen(true)} />
      <AccountRow icon={MessageCircleQuestion} label={t('Account.help')} onPress={() => router.push('/help')} />
      <LanguageSheet visible={languageOpen} onClose={() => setLanguageOpen(false)} returnTo="/profile" />
    </View>
  );
}

/** Tentang, Syarat dan Ketentuan, Privasi. */
export function AccountInfoLinks() {
  return (
    <View>
      <AccountRow icon={Info} label={t('Account.about')} onPress={() => router.push('/about')} />
      <AccountRow icon={FileText} label={t('Account.terms')} onPress={() => router.push('/terms')} />
      <WebRow page="/privacy" icon={ShieldCheck} label={t('Account.privacy')} />
    </View>
  );
}
