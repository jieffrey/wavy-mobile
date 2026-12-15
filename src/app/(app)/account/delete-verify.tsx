import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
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
import { Button } from '@/components/ui/button';
import { useExitConfirmation } from '@/components/ui/exit-confirmation-sheet';
import { InlineError } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { ApiError, apiPost } from '@/lib/api';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/error-message';
import { colors } from '@/theme/tokens';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

/**
 * Verifikasi email untuk Hapus Akun: kode OTP dari email akun dicek server lewat POST /me/deactivate/verify
 * (email harus = email akun sesi). Berhasil = confirm_token untuk langkah konfirmasi; akun belum berubah.
 */
export default function DeleteAccountVerifyScreen() {
  const insets = useSafeAreaInsets();
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(RESEND_SECONDS);
  // OTP sudah dikirim: keluar dari langkah ini selalu dikonfirmasi
  const { sheet: exitSheet, allowLeave } = useExitConfirmation(!loading);
  const input = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  async function verify(value = code) {
    if (!/^\d{6}$/.test(value)) {
      setCodeError(t('Auth.invalidOtp'));
      return;
    }
    setCodeError('');
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const res = await apiPost<{ confirm_token: string }>('/me/deactivate/verify', { email, code: value });
      allowLeave();
      router.replace({ pathname: '/account/delete-confirm', params: { email, token: res.confirm_token } });
    } catch (err) {
      setCode('');
      if (err instanceof ApiError && err.status === 404) setError(t('DeleteAccount.unavailable'));
      else if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details?.field === 'code')
        setCodeError(t('DeleteAccount.otpWrong'));
      else setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    if (resendIn > 0 || loading) return;
    setError('');
    setCodeError('');
    setNotice('');
    setLoading(true);
    try {
      await apiPost('/auth/send-otp', { email });
      setResendIn(RESEND_SECONDS);
      setCode('');
      setNotice(t('Auth.resent'));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function onChange(text: string) {
    const digits = text.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setCode(digits);
    setCodeError('');
    setError('');
    if (digits.length === OTP_LENGTH && !loading) verify(digits);
  }

  return (
    <View className="flex-1 bg-background">
      <CloseTitleHeader title={t('DeleteAccount.otpTitle')} closeLabel={t('Common.back')} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-6 px-4 pt-2"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
          <Text className="text-sm leading-6 text-muted-foreground">
            {t('DeleteAccount.otpPrompt')} <Text className="font-sans-semibold text-foreground">{email}</Text>
          </Text>

          <View className="gap-1.5">
            <Pressable onPress={() => input.current?.focus()} accessibilityLabel={t('DeleteAccount.otpLabel')}>
              <View className="flex-row justify-between gap-2">
                {Array.from({ length: OTP_LENGTH }).map((_, i) => {
                  const focused = i === Math.min(code.length, OTP_LENGTH - 1);
                  return (
                    <View
                      key={i}
                      className={cn(
                        'h-14 flex-1 items-center justify-center rounded-xl border-2',
                        codeError ? 'border-destructive' : focused ? 'border-info' : 'border-border'
                      )}>
                      <Text variant="mono" className="text-xl">
                        {code[i] ?? ''}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <TextInput
                ref={input}
                value={code}
                onChangeText={onChange}
                autoFocus
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={OTP_LENGTH}
                editable={!loading}
                caretHidden
                className="absolute h-full w-full opacity-0"
              />
            </Pressable>
            {codeError ? (
              <Text className="text-xs text-destructive" accessibilityRole="alert">
                {codeError}
              </Text>
            ) : null}
          </View>

          {error ? <InlineError message={error} /> : null}
          {notice ? <Text className="text-success">{notice}</Text> : null}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: loading, busy: loading }}
            disabled={loading}
            onPress={() => verify()}
            className={cn(
              'min-h-12 flex-row items-center justify-center gap-2 rounded-lg bg-primary active:opacity-80',
              loading && 'opacity-60'
            )}>
            {loading ? <ActivityIndicator color={colors['primary-foreground']} /> : null}
            <Text className="font-sans-semibold text-base text-primary-foreground">
              {loading ? t('DeleteAccount.verifying') : t('DeleteAccount.verify')}
            </Text>
          </Pressable>

          <View className="items-center gap-1">
            <Text className="text-muted-foreground">{t('Auth.noOtpReceived')}</Text>
            {resendIn > 0 ? (
              <Text variant="mono" className="text-muted-foreground">
                {t('Auth.resendIn', { count: resendIn })}
              </Text>
            ) : (
              <Button label={t('Auth.resendButton')} variant="ghost" onPress={resend} disabled={loading} />
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {exitSheet}
    </View>
  );
}
