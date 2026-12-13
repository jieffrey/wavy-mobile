import { Image } from 'expo-image';
import { router } from 'expo-router';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { HELP_TRANSITION } from '@/components/help/faq-list';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { openSupport, supportUrl } from '@/lib/support';
import { useSession } from '@/store/session';

const MASCOT = require('../../../assets/images/help/help-mascot.png') as number;

/**
 * Kartu "Masih Butuh Bantuan?". Tamu: ajakan masuk -> /login. Sudah masuk: tombol Customer Service bila
 * EXPO_PUBLIC_SUPPORT_URL terisi; kalau belum ada layanan CS, kartu hanya memberi tahu (tanpa tombol palsu).
 */
export function NeedHelpCard() {
  const signedIn = useSession().status === 'signed-in';
  const canContact = supportUrl() !== null;

  const body = !signedIn ? t('Help.needHelp.loginBody') : canContact ? t('Help.needHelp.contactBody') : t('Help.needHelp.unavailableBody');

  return (
    <Animated.View layout={HELP_TRANSITION} className="flex-row gap-4 rounded-[14px] bg-info-subtle p-5">
      <Image source={MASCOT} contentFit="cover" style={{ width: 56, height: 56, borderRadius: 28 }} accessible={false} />
      <View className="flex-1 gap-1.5">
        <Text className="font-sans-bold text-base text-foreground" accessibilityRole="header">
          {t('Help.needHelp.title')}
        </Text>
        <Text className="text-sm leading-5 text-muted-foreground">{body}</Text>
        {!signedIn ? (
          <Button variant="info" label={t('Help.needHelp.loginCta')} onPress={() => router.push('/login')} className="mt-2 self-start px-6" />
        ) : canContact ? (
          <Button variant="info" label={t('Help.needHelp.contactCta')} onPress={openSupport} className="mt-2 self-start px-6" />
        ) : null}
      </View>
    </Animated.View>
  );
}
