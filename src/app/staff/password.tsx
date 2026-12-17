import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseTitleHeader } from '@/components/account/account-parts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InlineError } from '@/components/ui/states';
import { t } from '@/i18n';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { staffPost } from '@/lib/staff/api';
import { useStaffSession } from '@/store/staff-session';

/** Ubah kata sandi petugas: kata sandi saat ini + baru (min. 8), dengan tombol mata di tiap field. */
export default function StaffPasswordScreen() {
  const insets = useSafeAreaInsets();
  const session = useStaffSession();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (next.length < 8) return setError(t('Staff.account.errPassword'));
    setSaving(true);
    setError('');
    try {
      await staffPost('/staff/me/password', { current_password: current, new_password: next });
      router.back();
      Alert.alert(t('Staff.account.passwordTitle'), t('Staff.account.passwordSaved'));
    } catch (err) {
      setError(err instanceof ApiError && err.code === 'WRONG_PASSWORD' ? t('Staff.account.errCurrent') : errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View className="flex-1 bg-background">
      <CloseTitleHeader title={t('Staff.account.passwordTitle')} closeLabel={t('Common.close')} onClose={() => router.back()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-5 px-4 pt-4">
          <Input
            password
            label={t('Staff.account.currentPassword')}
            value={current}
            onChangeText={(v) => {
              setCurrent(v);
              setError('');
            }}
            textContentType="password"
            editable={!saving}
          />
          <Input
            password
            label={t('Staff.account.newPassword')}
            value={next}
            onChangeText={(v) => {
              setNext(v);
              setError('');
            }}
            textContentType="newPassword"
            hint={t('Staff.account.passwordHint')}
            editable={!saving}
          />
          {error ? <InlineError message={error} /> : null}
        </ScrollView>
        <View className="border-t border-border px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
          <Button
            label={t('Staff.account.changePassword')}
            variant="info"
            size="lg"
            loading={saving}
            onPress={save}
            disabled={!current || !next || session.inactive}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
