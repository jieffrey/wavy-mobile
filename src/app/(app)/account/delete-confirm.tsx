import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseTitleHeader } from '@/components/account/account-parts';
import { Checkbox } from '@/components/ui/choice';
import { useExitConfirmation } from '@/components/ui/exit-confirmation-sheet';
import { InlineError } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { ApiError, apiPost } from '@/lib/api';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/error-message';
import { clearProfile } from '@/store/profile';
import { useSession } from '@/store/session';
import { colors } from '@/theme/tokens';

/**
 * Konfirmasi terakhir Hapus Akun. Baru di sini akun dinonaktifkan (POST /me/deactivate dengan confirm_token dari
 * verifikasi OTP), setelah pengguna mencentang pernyataan. Berhasil = sesi dihapus & layar "Akun Dinonaktifkan".
 */
export default function DeleteAccountConfirmScreen() {
  const insets = useSafeAreaInsets();
  const { signOut } = useSession();
  const { email = '', token = '' } = useLocalSearchParams<{ email?: string; token?: string }>();
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { sheet: exitSheet, allowLeave } = useExitConfirmation(!loading);

  async function deactivate() {
    if (!agree || loading) return;
    setError('');
    setLoading(true);
    try {
      await apiPost('/me/deactivate', { confirm_token: token });
      // layar selesai dibuka dulu (rute publik), baru sesi dihapus
      allowLeave();
      router.replace('/account/deactivated');
      clearProfile();
      signOut();
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setError(t('DeleteAccount.unavailable'));
      else if (err instanceof ApiError && err.code === 'VALIDATION_ERROR') setError(t('DeleteAccount.expired'));
      else setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View className="flex-1 bg-background">
      <CloseTitleHeader title={t('DeleteAccount.confirmTitle')} closeLabel={t('DeleteAccount.cancel')} />
      <ScrollView
        contentContainerClassName="gap-6 px-4 pt-2"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <Text className="text-sm leading-6 text-muted-foreground">{t('DeleteAccount.confirmBody', { email })}</Text>
        <Checkbox checked={agree} onChange={setAgree} label={t('DeleteAccount.confirmAgree')} />

        {error ? <InlineError message={error} /> : null}

        <View className="gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !agree || loading, busy: loading }}
            disabled={!agree || loading}
            onPress={deactivate}
            className={cn(
              'min-h-12 flex-row items-center justify-center gap-2 rounded-lg bg-primary active:opacity-80',
              (!agree || loading) && 'opacity-50'
            )}>
            {loading ? <ActivityIndicator color={colors['primary-foreground']} /> : null}
            <Text className="font-sans-semibold text-base text-primary-foreground">
              {loading ? t('DeleteAccount.deactivating') : t('DeleteAccount.confirm')}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={() => {
              allowLeave();
              router.dismissTo('/account/edit');
            }}
            className="min-h-12 items-center justify-center rounded-lg active:bg-muted">
            <Text className="font-sans-semibold text-base text-info">{t('DeleteAccount.cancel')}</Text>
          </Pressable>
        </View>
      </ScrollView>
      {exitSheet}
    </View>
  );
}
