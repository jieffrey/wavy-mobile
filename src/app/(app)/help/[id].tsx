import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FaqAnswer } from '@/components/help/faq-answer';
import { isFaqId } from '@/components/help/faq-list';
import { BackHeader } from '@/components/ui/back-header';
import { EmptyState } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';

// Detail satu FAQ (/help/<id>): header "FAQ" + kembali, judul pertanyaan tebal, garis pemisah, jawaban.
// Satu halaman dinamis untuk semua pertanyaan; bisa dibuka langsung lewat URL/deep link.
export default function FaqDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const valid = isFaqId(id);

  return (
    <View className="flex-1 bg-background">
      <BackHeader title={t('Help.faqTitle')} fallback="/help" />
      {valid ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerClassName="w-full max-w-[640px] self-center px-5 pt-6"
          contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
          <Text variant="display" className="text-xl leading-7" accessibilityRole="header">
            {t(`Help.faq.${id}.q`)}
          </Text>
          <View className="my-5 h-px bg-border" />
          <FaqAnswer source={t(`Help.faq.${id}.a`)} />
        </ScrollView>
      ) : (
        <EmptyState
          title={t('Errors.notFound')}
          action={{ label: t('Help.backToHelp'), onPress: () => router.replace('/help') }}
        />
      )}
    </View>
  );
}
