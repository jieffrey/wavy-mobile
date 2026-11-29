import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LoginBackdrop } from '@/components/brand/login-backdrop';
import { WavyLogo } from '@/components/brand/wavy-logo';
import { Button } from '@/components/ui/button';
import { InlineError } from '@/components/ui/states';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { staffPost, type StaffLogin } from '@/lib/staff/api';
import { useStaffSession } from '@/store/staff-session';
import { colors } from '@/theme/tokens';

/**
 * Masuk sebagai petugas gate (email + kata sandi dari EO/admin). Dipakai juga untuk login ulang saat token
 * kedaluwarsa — antrean scan offline tetap tersimpan dan dikirim setelah masuk.
 */
export default function StaffLoginScreen() {
  const session = useStaffSession();
  const [email, setEmail] = useState(session.staff?.email ?? '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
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
      <View className="overflow-hidden pb-10">
        <LoginBackdrop />
        <SafeAreaView edges={['top']} className="items-start gap-3 px-6 pt-10">
          <View className="flex-row items-center gap-3">
            <WavyLogo size={40} color={colors['primary-foreground']} />
            <Text variant="display" className="text-3xl text-primary-foreground">
              Wavy
            </Text>
          </View>
          <View className="flex-row items-center gap-2 rounded-full bg-primary-foreground/20 px-3 py-1">
            <ShieldCheck color={colors['primary-foreground']} size={14} />
            <Text className="text-xs font-sans-semibold text-primary-foreground">{t('Staff.login.badge')}</Text>
          </View>
        </SafeAreaView>
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="-mt-6 flex-1">
        <ScrollView
          keyboardShouldPersistTaps="handled"
          className="flex-1 rounded-t-3xl bg-background"
          contentContainerClassName="gap-5 px-6 pb-10 pt-8">
          <View className="gap-1">
            <Text variant="display" className="text-2xl" accessibilityRole="header">
              {reauth ? t('Staff.login.reauthTitle') : t('Staff.login.title')}
            </Text>
            <Text className="text-muted-foreground">{reauth ? t('Staff.login.reauthPrompt') : t('Staff.login.prompt')}</Text>
          </View>
          <Input
            label={t('Staff.login.email')}
            value={email}
            onChangeText={setEmail}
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
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
            editable={!loading}
          />
          {error ? <InlineError message={error} /> : null}
          <Button label={loading ? t('Staff.login.submitting') : t('Staff.login.submit')} loading={loading} onPress={submit} size="lg" />
          {!reauth ? (
            <Button label={t('Staff.login.backToCustomer')} variant="ghost" onPress={() => router.replace('/login')} disabled={loading} />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
