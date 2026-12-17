import { router } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseTitleHeader } from '@/components/account/account-parts';
import { useExitConfirmation } from '@/components/ui/exit-confirmation-sheet';
import { InlineError } from '@/components/ui/states';
import { MAX_FONT_SCALE, Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { ApiError, apiPost } from '@/lib/api';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/error-message';
import { loginSchema, validateForm } from '@/lib/validation';
import { useSession } from '@/store/session';
import { colors } from '@/theme/tokens';

/**
 * Hapus Akun (penonaktifan): pengguna mengetik ulang email akunnya. Email harus valid dan sama dengan email
 * akun yang login; lalu OTP diminta lewat POST /auth/send-otp (mekanisme OTP backend yang sama dengan login)
 * dan pengguna lanjut ke verifikasi. Belum ada perubahan akun di langkah ini. Batal = kembali ke Edit Profil.
 */
export default function DeleteAccountScreen() {
  const insets = useSafeAreaInsets();
  const { customer } = useSession();
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // X selalu meminta konfirmasi "Tinggalkan halaman ini?"; tombol back / gesture hanya setelah email diketik
  // (proses berjalan). Batal = pilihan eksplisit, langsung kembali ke Edit Profil.
  const { sheet: exitSheet, allowLeave, confirmLeave } = useExitConfirmation(email.trim() !== '' && !loading);

  async function handleContinue() {
    const checked = validateForm<typeof loginSchema, 'email'>(loginSchema, { email });
    if (!checked.data) {
      setFieldError(checked.errors?.email ?? '');
      return;
    }
    const typed = checked.data.email.toLowerCase();
    if (!customer || typed !== customer.email.trim().toLowerCase()) {
      setFieldError(t('DeleteAccount.emailMismatch'));
      return;
    }
    setFieldError('');
    setError('');
    setLoading(true);
    try {
      await apiPost('/auth/send-otp', { email: typed });
      router.push({ pathname: '/account/delete-verify', params: { email: typed } });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'VALIDATION_ERROR') setFieldError(errorMessage(err));
      else setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="flex-1 bg-background">
      <CloseTitleHeader
        title={t('DeleteAccount.title')}
        closeLabel={t('DeleteAccount.close')}
        onClose={
          loading
            ? () => {}
            : () => confirmLeave(() => (router.canGoBack() ? router.back() : router.replace('/account/edit')))
        }
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-6 px-4 pt-2"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
          <Text className="text-sm leading-6 text-muted-foreground">{t('DeleteAccount.description')}</Text>

          <View className="gap-1.5">
            <Text className="font-sans-medium text-sm leading-5 text-foreground">{t('DeleteAccount.email')}</Text>
            <View
              className={cn(
                'min-h-12 flex-row items-center gap-3 rounded-lg border bg-background px-4',
                fieldError ? 'border-destructive' : 'border-input'
              )}>
              <Mail color={colors['muted-foreground']} size={20} />
              <TextInput
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  setFieldError('');
                  setError('');
                }}
                placeholder={t('DeleteAccount.emailPlaceholder')}
                placeholderTextColor={colors['muted-foreground']}
                accessibilityLabel={t('DeleteAccount.emailPlaceholder')}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="send"
                onSubmitEditing={handleContinue}
                editable={!loading}
                maxFontSizeMultiplier={MAX_FONT_SCALE}
                className="min-h-12 flex-1 font-sans text-base text-foreground"
              />
            </View>
            {fieldError ? (
              <Text className="text-xs text-destructive" accessibilityRole="alert">
                {fieldError}
              </Text>
            ) : null}
          </View>

          {error ? <InlineError message={error} /> : null}

          <View className="gap-2">
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: loading, busy: loading }}
              disabled={loading}
              onPress={handleContinue}
              className={cn(
                'min-h-12 flex-row items-center justify-center gap-2 rounded-lg bg-primary active:opacity-80',
                loading && 'opacity-60'
              )}>
              {loading ? <ActivityIndicator color={colors['primary-foreground']} /> : null}
              <Text className="font-sans-semibold text-base text-primary-foreground">
                {loading ? t('DeleteAccount.sending') : t('DeleteAccount.continue')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={loading}
              onPress={() => {
                allowLeave();
                if (router.canGoBack()) router.back();
                else router.replace('/account/edit');
              }}
              className="min-h-12 items-center justify-center rounded-lg active:bg-muted">
              <Text className="font-sans-semibold text-base text-info">{t('DeleteAccount.cancel')}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {exitSheet}
    </View>
  );
}
