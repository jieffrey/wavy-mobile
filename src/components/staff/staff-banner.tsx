import { router } from 'expo-router';
import { KeyRound, ShieldOff } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { useStaffSession } from '@/store/staff-session';
import { colors } from '@/theme/tokens';

/**
 * Status sesi staff yang perlu tindakan: token kedaluwarsa (scan tetap jalan, login ulang sebelum sinkron)
 * atau akun dinonaktifkan (data tiket dihapus; antrean scan lama masih bisa dikirim).
 */
export function StaffBanner() {
  const { needsReauth, inactive } = useStaffSession();
  if (inactive)
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/staff-login')}
        className="mx-4 mb-3 flex-row items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 active:opacity-80">
        <ShieldOff color={colors.destructive} size={16} />
        <Text className="flex-1 text-xs text-destructive">{t('Staff.session.inactive')}</Text>
      </Pressable>
    );
  if (needsReauth)
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/staff-login')}
        className="mx-4 mb-3 flex-row items-start gap-2 rounded-lg bg-info-subtle px-3 py-2 active:opacity-80">
        <KeyRound color={colors.info} size={16} />
        <View className="flex-1">
          <Text className="text-xs text-info">{t('Staff.session.expired')}</Text>
          <Text className="text-xs font-sans-semibold text-info">{t('Staff.session.relogin')}</Text>
        </View>
      </Pressable>
    );
  return null;
}
