import { Mail } from 'lucide-react-native';
import { forwardRef, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, TextInput, View, type TextInputProps } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { MAX_FONT_SCALE, Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { openWebPage, webPageUrl } from '@/lib/web-links';
import { colors } from '@/theme/tokens';

// Bagian panel login (layar masuk customer): field email berikon, tombol biru, pemisah "or continue with",
// tombol Google, dan teks persetujuan Syarat & Privasi.

/** Field email: border abu-abu tipis, radius 12, ikon amplop di kiri. */
export const EmailField = forwardRef<ComponentRef<typeof TextInput>, TextInputProps & { error?: string }>(function EmailField(
  { error, editable = true, ...props },
  ref
) {
  return (
    <View className="gap-1.5">
      <View
        className={cn(
          'h-14 flex-row items-center gap-3 rounded-xl border bg-background px-4',
          error ? 'border-destructive' : 'border-border'
        )}>
        <Mail color={colors['muted-foreground']} size={20} strokeWidth={1.8} />
        <TextInput
          ref={ref}
          editable={editable}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          placeholderTextColor={colors['muted-foreground']}
          className="h-full flex-1 font-sans text-[15px] text-foreground"
          {...props}
        />
      </View>
      {error ? (
        <Text className="text-xs text-destructive" accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
});

/** Tombol utama biru selebar panel, teks putih tebal. */
export function BlueButton({ label, onPress, loading }: { label: string; onPress: () => void; loading?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: !!loading, disabled: !!loading }}
      disabled={loading}
      onPress={onPress}
      className={cn('h-14 flex-row items-center justify-center gap-2 rounded-xl bg-info active:opacity-85', loading && 'opacity-80')}>
      {loading ? <ActivityIndicator color={colors['info-foreground']} /> : null}
      <Text className="font-sans-bold text-base text-info-foreground">{label}</Text>
    </Pressable>
  );
}

/** Garis tipis kiri-kanan dengan teks di tengah. */
export function OrDivider() {
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-px flex-1 bg-border" />
      <Text className="text-sm text-muted-foreground">{t('Auth.orContinueWith')}</Text>
      <View className="h-px flex-1 bg-border" />
    </View>
  );
}

// Logo resmi "G" Google empat warna (warna merek, bukan token tema).
function GoogleIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

function SocialButton({ icon, label, onPress, disabled }: { icon: ReactNode; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      className="h-14 flex-1 flex-row items-center justify-center gap-2.5 rounded-xl border border-border bg-background active:bg-muted">
      {icon}
      <Text className="font-sans-semibold text-[15px] text-foreground">{label}</Text>
    </Pressable>
  );
}

/** Tombol masuk dengan Google selebar panel. */
export function GoogleButton({ onPress, disabled, loading }: { onPress: () => void; disabled?: boolean; loading?: boolean }) {
  return (
    <View className="flex-row">
      <SocialButton
        icon={<GoogleIcon />}
        label={loading ? t('Auth.googleOpening') : t('Auth.continueWithGoogle')}
        onPress={onPress}
        disabled={disabled || loading}
      />
    </View>
  );
}

/** "By continuing, you agree to Wavy's / Terms & Conditions and Privacy Policy." — tautan ke halaman web. */
export function LegalNote() {
  const link = (page: '/terms' | '/privacy', label: string) =>
    webPageUrl(page) ? (
      <Text accessibilityRole="link" onPress={() => openWebPage(page)} className="font-sans-medium text-info">
        {label}
      </Text>
    ) : (
      <Text className="font-sans-medium text-info">{label}</Text>
    );
  return (
    <Text className="text-center text-[13px] leading-5 text-muted-foreground">
      {t('Auth.agreePrefix')}
      {'\n'}
      {link('/terms', t('Auth.termsLink'))} {t('Auth.and')} {link('/privacy', t('Auth.privacyLink'))}.
    </Text>
  );
}
