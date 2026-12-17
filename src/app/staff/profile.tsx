import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseTitleHeader } from '@/components/account/account-parts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InlineError } from '@/components/ui/states';
import { t } from '@/i18n';
import { errorMessage } from '@/lib/error-message';
import { staffPatch, type StaffProfile } from '@/lib/staff/api';
import { useStaffSession } from '@/store/staff-session';

/** Ubah Profil petugas: nama (email & penyelenggara hanya dibaca; diatur penyelenggara). */
export default function StaffProfileScreen() {
  const insets = useSafeAreaInsets();
  const session = useStaffSession();
  const staff = session.staff;
  const [name, setName] = useState(staff?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const dirty = name.trim() !== (staff?.name ?? '').trim();

  async function save() {
    if (name.trim().length < 2) return setError(t('Staff.account.errName'));
    setSaving(true);
    setError('');
    try {
      const updated = await staffPatch<StaffProfile>('/staff/me', { name: name.trim() });
      await session.updateStaff(updated);
      router.back();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View className="flex-1 bg-background">
      <CloseTitleHeader title={t('Staff.account.editProfile')} closeLabel={t('Common.close')} onClose={() => router.back()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-5 px-4 pt-4">
          <Input
            label={t('Staff.account.name')}
            value={name}
            onChangeText={(v) => {
              setName(v);
              setError('');
            }}
            maxLength={80}
            editable={!session.inactive && !saving}
          />
          <Input label={t('Staff.account.email')} value={staff?.email ?? ''} editable={false} />
          <Input label={t('Staff.account.organizer')} value={staff?.organizer.name ?? ''} editable={false} />
          {error ? <InlineError message={error} /> : null}
        </ScrollView>
        <View className="border-t border-border px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
          <Button
            label={t('Staff.account.saveName')}
            variant="info"
            size="lg"
            loading={saving}
            onPress={save}
            disabled={!dirty || session.inactive}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
