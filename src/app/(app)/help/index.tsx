import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FaqList } from '@/components/help/faq-list';
import { NeedHelpCard } from '@/components/help/need-help-card';
import { BackHeader } from '@/components/ui/back-header';
import { t } from '@/i18n';

// Pusat Bantuan: header tetap (di luar ScrollView), FAQ accordion + lihat lebih banyak,
// dan kartu "Masih Butuh Bantuan?". Terbuka untuk tamu.
export default function HelpScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background">
      <BackHeader title={t('Help.title')} fallback="/profile" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="w-full max-w-[640px] self-center gap-6 px-4 pt-5"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <FaqList />
        <NeedHelpCard />
      </ScrollView>
    </View>
  );
}
