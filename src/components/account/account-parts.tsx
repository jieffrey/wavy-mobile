import { Image } from 'expo-image';
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

// Potongan UI bersama layar akun (Akun, Detail Akun, Edit Profil, Hapus Akun).

/** Banner karakter Wavy (assets/images/account/account-done-login.png, 2048 x 768). Rasio asli, tidak diregangkan. */
export const ACCOUNT_BANNER = require('../../../assets/images/account/account-done-login.png') as number;
export const BANNER_RATIO = 2048 / 768;

export function AccountBanner({ style, className }: { style?: StyleProp<ViewStyle>; className?: string }) {
  return (
    <View
      className={cn('w-full overflow-hidden', className)}
      style={[{ aspectRatio: BANNER_RATIO }, style]}
      accessible={false}>
      <Image
        source={ACCOUNT_BANNER}
        contentFit="cover"
        contentPosition="center"
        style={{ width: '100%', height: '100%' }}
      />
    </View>
  );
}

/** Foto profil bulat; tanpa foto = inisial nama di lingkaran biru muda. */
export function ProfileAvatar({ uri, name, size = 48 }: { uri?: string | null; name?: string | null; size?: number }) {
  const initial = (name?.trim() || 'W').charAt(0).toUpperCase();
  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full bg-info-subtle"
      style={{ width: size, height: size }}
      accessibilityRole="image"
      accessibilityLabel={t('AccountPage.profilePhoto')}>
      {uri ? (
        <Image source={{ uri }} contentFit="cover" style={{ width: size, height: size }} transition={150} />
      ) : (
        <Text className="font-sans-semibold text-info" style={{ fontSize: size * 0.4, lineHeight: size * 0.5 }}>
          {initial}
        </Text>
      )}
    </View>
  );
}

/** Judul section dengan aksen garis vertikal biru di kiri. */
export function SectionTitle({ children }: { children: string }) {
  return (
    <View className="flex-row items-center gap-2.5">
      <View className="h-5 w-1 rounded-full bg-info" />
      <Text className="font-sans-semibold text-base leading-6 text-foreground" accessibilityRole="header">
        {children}
      </Text>
    </View>
  );
}

/** Kartu putih berbingkai tipis dan bersudut bulat. */
export function AccountCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <View className={cn('overflow-hidden rounded-xl border border-border bg-background', className)}>{children}</View>
  );
}

/** Baris label (abu, kecil) + nilai (tebal) di dalam kartu. */
export function InfoRow({
  label,
  value,
  right,
  last,
}: {
  label: string;
  value: string;
  right?: ReactNode;
  last?: boolean;
}) {
  return (
    <View className={cn('mx-4 flex-row items-center gap-3 py-3.5', !last && 'border-b border-border')}>
      <View className="flex-1 gap-0.5">
        <Text className="text-xs leading-4 text-muted-foreground">{label}</Text>
        <Text className="font-sans-semibold text-sm leading-5 text-foreground">{value}</Text>
      </View>
      {right}
    </View>
  );
}

/**
 * Header layar modal (Edit Profil, Hapus Akun): tombol tutup (X) bulat putih berbayang tipis di kiri atas,
 * judul besar di bawahnya, aksi opsional di kanan judul.
 */
export function CloseTitleHeader({
  title,
  closeLabel,
  onClose,
  right,
}: {
  title: string;
  closeLabel: string;
  onClose?: () => void;
  right?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View className="bg-background px-4 pb-2" style={{ paddingTop: insets.top + 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        hitSlop={8}
        onPress={onClose ?? (() => (router.canGoBack() ? router.back() : router.replace('/profile')))}
        className="h-10 w-10 items-center justify-center rounded-full bg-background active:opacity-70"
        style={{
          shadowColor: colors.foreground,
          shadowOpacity: 0.12,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
          elevation: 3,
        }}>
        <X color={colors.foreground} size={20} strokeWidth={2.2} />
      </Pressable>
      <View className="mt-4 flex-row items-center gap-3">
        <Text variant="display" className="flex-1 text-2xl leading-8 tracking-normal" accessibilityRole="header">
          {title}
        </Text>
        {right}
      </View>
    </View>
  );
}
