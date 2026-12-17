import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthCarousel } from '@/components/auth/auth-carousel';
import { BlueButton, EmailField } from '@/components/auth/login-parts';
import { Button } from '@/components/ui/button';
import { InlineError } from '@/components/ui/states';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { staffPost, type StaffLogin } from '@/lib/staff/api';
import { useStaffSession } from '@/store/staff-session';

/**
 * Masuk sebagai petugas gate (email + kata sandi dari EO/admin). Dipakai juga untuk login ulang saat token
 * kedaluwarsa — antrean scan offline tetap tersimpan dan dikirim setelah masuk.
 * Tampilan mengikuti login pelanggan (AuthCarousel + panel putih) tanpa tombol Google.
 */
export default function StaffLoginScreen() {
  const session = useStaffSession();
  const [email, setEmail] = useState(session.staff?.email ?? '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [panelH, setPanelH] = useState(360);
  const { width, height: screenH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reauth = session.status === 'signed-in';

  async function submit() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t('Staff.login.invalidEmail'));
    if (!password) return setError(t('Staff.login.passwordRequired'));
    setLoading(true);
    setError('');
    try {
      const res = await staffPost<StaffLogin>('/staff/login', { email: email.trim().toLowerCase(), password });
      await session.signIn(res);
      if (reauth) router.back();
      else router.replace('/staff' as Href);
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? t('Staff.login.wrong') : errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      {/* latar & ilustrasi sama dengan login pelanggan */}
      <AuthCarousel width={width} height={screenH} top={insets.top + 56} bottom={panelH} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 justify-end">
        <View
          className="overflow-hidden rounded-t-[28px] bg-background"
          onLayout={(e) => setPanelH(e.nativeEvent.layout.height)}
          style={{ maxHeight: screenH - insets.top - 56 }}>
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerClassName="gap-5 px-6 pt-3"
            contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
            <View className="h-1 w-10 self-center rounded-full bg-border" accessible={false} />
            <View className="gap-1 pt-2">
              <Text variant="display" className="text-2xl" accessibilityRole="header">
                {reauth ? t('Staff.login.reauthTitle') : t('Staff.login.title')}
              </Text>
              <Text className="text-muted-foreground">{reauth ? t('Staff.login.reauthPrompt') : t('Staff.login.prompt')}</Text>
            </View>
            <EmailField
              placeholder={t('Staff.login.email')}
              accessibilityLabel={t('Staff.login.email')}
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                setError('');
              }}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              editable={!loading}
            />
            <Input
              label={t('Staff.login.password')}
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                setError('');
              }}
              password
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={submit}
              editable={!loading}
            />
            {error ? <InlineError message={error} /> : null}
            <BlueButton
              label={loading ? t('Staff.login.submitting') : t('Staff.login.submit')}
              loading={loading}
              onPress={submit}
            />
            {!reauth ? (
              <Button label={t('Staff.login.backToCustomer')} variant="ghost" onPress={() => router.replace('/login')} disabled={loading} />
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
