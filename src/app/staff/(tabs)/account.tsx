import { LogOut } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';

import { LocalePicker } from '@/components/profile/locale-picker';
import { StaffBanner } from '@/components/staff/staff-banner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageHeader, Screen } from '@/components/ui/screen';
import { InlineError } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/error-message';
import { staffPatch, staffPost, type StaffProfile } from '@/lib/staff/api';
import { pendingScanCount } from '@/lib/staff/logout-guard';
import { useStaffSession } from '@/store/staff-session';
import { colors } from '@/theme/tokens';

/** Pengaturan akun staff: profil (nama), ubah kata sandi, bahasa, keluar (menghapus data tiket di HP). */
export default function StaffAccountScreen() {
  const session = useStaffSession();
  const staff = session.staff;
  const [name, setName] = useState(staff?.name ?? '');
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState('');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwDone, setPwDone] = useState(false);

  async function saveName() {
    if (name.trim().length < 2) return setNameMsg(t('Staff.account.errName'));
    setSavingName(true);
    setNameMsg('');
    try {
      const updated = await staffPatch<StaffProfile>('/staff/me', { name: name.trim() });
      await session.updateStaff(updated);
      setNameMsg(t('Staff.account.saved'));
    } catch (err) {
      setNameMsg(errorMessage(err));
    } finally {
      setSavingName(false);
    }
  }

  async function savePassword() {
    if (next.length < 8) return setPwError(t('Staff.account.errPassword'));
    setSavingPw(true);
    setPwError('');
    setPwDone(false);
    try {
      await staffPost('/staff/me/password', { current_password: current, new_password: next });
      setCurrent('');
      setNext('');
      setPwDone(true);
    } catch (err) {
      setPwError(err instanceof ApiError && err.code === 'WRONG_PASSWORD' ? t('Staff.account.errCurrent') : errorMessage(err));
    } finally {
      setSavingPw(false);
    }
  }

  async function logout() {
    const pending = await pendingScanCount();
    Alert.alert(
      t('Staff.account.logoutTitle'),
      pending > 0 ? t('Staff.account.logoutPending', { n: pending }) : t('Staff.account.logoutText'),
      [
        { text: t('Staff.account.cancel'), style: 'cancel' },
        { text: t('Staff.account.logout'), style: 'destructive', onPress: () => void session.signOut() },
      ]
    );
  }

  return (
    <Screen>
      <PageHeader eyebrow={staff?.organizer.name} title={t('Staff.account.title')} />
      <StaffBanner />
      <ScrollView contentContainerClassName="gap-6 px-4 pb-10">
        <View className="gap-3 rounded-xl border border-border p-4">
          <Text variant="label">{t('Staff.account.profile')}</Text>
          <Text variant="mono" className="text-sm text-muted-foreground">
            {staff?.email}
          </Text>
          <Input label={t('Staff.account.name')} value={name} onChangeText={setName} maxLength={80} editable={!session.inactive} />
          {nameMsg ? <Text className="text-xs text-muted-foreground">{nameMsg}</Text> : null}
          <Button label={t('Staff.account.saveName')} variant="outline" loading={savingName} onPress={saveName} disabled={session.inactive} />
        </View>

        <View className="gap-3 rounded-xl border border-border p-4">
          <Text variant="label">{t('Staff.account.passwordTitle')}</Text>
          <Input label={t('Staff.account.currentPassword')} value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
          <Input label={t('Staff.account.newPassword')} value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" hint={t('Staff.account.passwordHint')} />
          {pwError ? <InlineError message={pwError} /> : null}
          {pwDone ? <Text className="text-xs text-success">{t('Staff.account.passwordSaved')}</Text> : null}
          <Button
            label={t('Staff.account.changePassword')}
            variant="outline"
            loading={savingPw}
            onPress={savePassword}
            disabled={!current || !next || session.inactive}
          />
        </View>

        <View className="gap-3 rounded-xl border border-border p-4">
          <Text variant="label">{t('Staff.account.language')}</Text>
          <LocalePicker returnTo="/staff/account" />
        </View>

        <Button
          label={t('Staff.account.logout')}
          variant="destructive"
          icon={<LogOut color={colors.destructive} size={18} />}
          onPress={logout}
        />
      </ScrollView>
    </Screen>
  );
}
