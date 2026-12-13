import { ChevronRight, FileText, Info, Languages, MessageCircleQuestion, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { useLanguageChooser } from '@/hooks/use-language-chooser';
import { t } from '@/i18n';
import { openWebPage, webPageUrl, type WebPage } from '@/lib/web-links';
import { colors } from '@/theme/tokens';

export function AccountRow({
  icon: Icon,
  label,
  detail,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  detail?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="min-h-14 flex-row items-center gap-3 border-b border-border px-4 py-3 active:bg-muted">
      <Icon color={colors.info} size={22} strokeWidth={1.7} />
      <Text className="flex-1 font-sans-medium text-sm">{label}</Text>
      {detail ? <Text className="text-xs text-muted-foreground">{detail}</Text> : null}
      {onPress ? <ChevronRight color={colors.foreground} size={18} /> : null}
    </Pressable>
  );
}

const INFO: { page: WebPage; icon: LucideIcon; label: () => string }[] = [
  { page: '/about', icon: Info, label: () => t('Account.about') },
  { page: '/terms', icon: FileText, label: () => t('Account.terms') },
  { page: '/privacy', icon: ShieldCheck, label: () => t('Account.privacy') },
];

/** Bahasa + Pusat Bantuan (baris atas akun tamu). */
export function AccountPreferences() {
  const chooseLanguage = useLanguageChooser('/profile');
  return (
    <View>
      <AccountRow icon={Languages} label={t('Menu.language')} onPress={chooseLanguage} />
      {webPageUrl('/how-to-buy') ? (
        <AccountRow icon={MessageCircleQuestion} label={t('Account.help')} onPress={() => openWebPage('/how-to-buy')} />
      ) : null}
    </View>
  );
}

/** Tentang, Syarat, Privasi (halaman website). */
export function AccountInfoLinks() {
  return (
    <View>
      {INFO.filter((i) => webPageUrl(i.page)).map((i) => (
        <AccountRow key={i.page} icon={i.icon} label={i.label()} onPress={() => openWebPage(i.page)} />
      ))}
    </View>
  );
}
