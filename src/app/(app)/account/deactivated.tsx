import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { colors } from '@/theme/tokens';

/** Hasil Hapus Akun: akun sudah dinonaktifkan server & sesi di perangkat ini sudah dihapus (rute publik). */
export default function AccountDeactivatedScreen() {
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-background">
      <View className="flex-1 items-center justify-center gap-4 px-8">
        <View className="h-20 w-20 items-center justify-center rounded-full bg-info">
          <Check color={colors['info-foreground']} size={40} strokeWidth={3} />
        </View>
        <Text variant="display" className="text-center text-2xl tracking-normal" accessibilityRole="header">
          {t('DeleteAccount.doneTitle')}
        </Text>
        <Text className="text-center text-sm leading-6 text-muted-foreground">{t('DeleteAccount.doneBody')}</Text>
      </View>
      <View className="px-4 pb-4">
        <Button label={t('DeleteAccount.doneCta')} variant="info" size="lg" onPress={() => router.replace('/')} />
      </View>
    </SafeAreaView>
  );
}
