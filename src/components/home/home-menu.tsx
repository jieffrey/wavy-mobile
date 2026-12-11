import { Image } from 'expo-image';
import { router } from 'expo-router';
import { CalendarDays, Languages, MessageCircleQuestion, UserRound, X, type LucideIcon } from 'lucide-react-native';
import { Modal, Pressable, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { WavyLogo } from '@/components/brand/wavy-logo';
import { Text } from '@/components/ui/text';
import { useLanguageChooser } from '@/hooks/use-language-chooser';
import { t } from '@/i18n';
import { openWebPage, webPageUrl } from '@/lib/web-links';
import { colors } from '@/theme/tokens';

function Row({ icon: Icon, label, onPress, last }: { icon: LucideIcon; label: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`min-h-12 flex-row items-center gap-4 px-4 py-3 active:bg-muted ${last ? '' : 'border-b border-border'}`}>
      <Icon color={colors.foreground} size={20} strokeWidth={1.8} />
      <Text className="font-sans-medium text-sm">{label}</Text>
    </Pressable>
  );
}

/** Kartu foto miring (ilustrasi onboarding Wavy) sebagai hiasan di bawah menu. */
function Polaroid({ source, rotate, className }: { source: number; rotate: string; className: string }) {
  return (
    <View
      className={`absolute rounded-xl bg-background p-2 pb-8 ${className}`}
      style={{
        transform: [{ rotate }],
        shadowColor: colors.foreground,
        shadowOpacity: 0.15,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 6,
      }}>
      <Image source={source} contentFit="cover" style={{ width: '100%', flex: 1, borderRadius: 8 }} accessible={false} />
      <View className="absolute bottom-1.5 left-0 right-0 flex-row items-center justify-center gap-1">
        <WavyLogo size={16} color={colors.primary} />
        <Text variant="display" className="text-xs text-foreground">
          Wavy
        </Text>
      </View>
    </View>
  );
}

/** Menu Beranda (ikon ☰): Akun, Kalender Event, Bahasa, Pusat Bantuan. */
export function HomeMenu({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const chooseLanguage = useLanguageChooser('/');
  const go = (fn: () => void) => () => {
    onClose();
    fn();
  };
  const hasHelp = webPageUrl('/how-to-buy') !== null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 bg-background/90">
        <SafeAreaView edges={['top', 'bottom']} className="flex-1">
          <View className="px-4 pt-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('Menu.close')}
              onPress={onClose}
              hitSlop={8}
              className="h-11 w-11 items-center justify-center rounded-full bg-background active:opacity-70"
              style={{ shadowColor: colors.foreground, shadowOpacity: 0.12, shadowRadius: 8, elevation: 4 }}>
              <X color={colors.foreground} size={20} />
            </Pressable>
          </View>

          {visible ? (
            <Animated.View
              entering={FadeInDown.duration(220).reduceMotion(ReduceMotion.System)}
              className="mx-4 mt-3 overflow-hidden rounded-2xl bg-background"
              style={{ shadowColor: colors.foreground, shadowOpacity: 0.1, shadowRadius: 16, elevation: 6 }}>
              <Row icon={UserRound} label={t('Menu.account')} onPress={go(() => router.navigate('/profile'))} />
              <Row icon={CalendarDays} label={t('Menu.calendar')} onPress={go(() => router.navigate('/calendar'))} />
              <Row icon={Languages} label={t('Menu.language')} onPress={go(() => setTimeout(chooseLanguage, 350))} last={!hasHelp} />
              {hasHelp ? (
                <Row icon={MessageCircleQuestion} label={t('Menu.help')} onPress={go(() => openWebPage('/how-to-buy'))} last />
              ) : null}
            </Animated.View>
          ) : null}

          <View className="flex-1" pointerEvents="none">
            <Polaroid
              source={require('../../../assets/images/onboarding/onboarding-1.png')}
              rotate="-14deg"
              className="left-6 top-8 h-40 w-56"
            />
            <Polaroid
              source={require('../../../assets/images/onboarding/onboarding-2.png')}
              rotate="-8deg"
              className="right-8 top-40 h-60 w-48"
            />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
