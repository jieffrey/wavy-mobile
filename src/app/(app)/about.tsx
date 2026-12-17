import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { t, type MessageKey } from '@/i18n';
import { colors } from '@/theme/tokens';

// Tentang Wavy di dalam app: isi sama dengan halaman /about di web, tetapi tanpa banner, hanya teks.
// Header sama dengan Syarat dan Ketentuan (kembali + judul), isi satu kolom px-7: deskripsi singkat, dua fakta
// (kapan & dari mana Wavy berawal), paragraf cerita, lalu kalimat penutup yang sedikit lebih menonjol.
const BODY = 'text-base leading-[26px] text-foreground/80';
const PARAGRAPHS: MessageKey[] = ['AboutWavy.p1', 'AboutWavy.p2', 'AboutWavy.p3', 'AboutWavy.p4'];
const FACTS: { label: MessageKey; value: MessageKey }[] = [
  { label: 'AboutWavy.startedLabel', value: 'AboutWavy.startedValue' },
  { label: 'AboutWavy.originLabel', value: 'AboutWavy.originValue' },
];

function AboutHeader() {
  return (
    <SafeAreaView edges={['top']} className="border-b border-border bg-background">
      <View className="h-[84px] flex-row items-center gap-3 px-7">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('Common.back')}
          hitSlop={12}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
          className="-ml-2 h-11 w-11 items-center justify-center rounded-full active:bg-muted">
          <ArrowLeft color={colors.foreground} size={28} strokeWidth={2.2} />
        </Pressable>
        <Text
          variant="display"
          className="flex-1 text-[26px] leading-8"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          accessibilityRole="header">
          {t('AboutWavy.title')}
        </Text>
      </View>
    </SafeAreaView>
  );
}

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background">
      <AboutHeader />
      <ScrollView
        contentContainerClassName="w-full max-w-[720px] self-center px-7 pt-8"
        contentContainerStyle={{ paddingBottom: insets.bottom + 48 }}>
        <Text className="font-sans-medium text-lg leading-7 text-foreground">{t('AboutWavy.intro')}</Text>

        <View className="mt-8 gap-5 border-b border-border pb-8">
          {FACTS.map((f) => (
            <View key={f.label} className="border-l-2 border-primary pl-4">
              <Text className="font-sans-bold text-xs uppercase tracking-wide text-muted-foreground">{t(f.label)}</Text>
              <Text className="mt-1 font-sans-bold text-base leading-6 text-foreground">{t(f.value)}</Text>
            </View>
          ))}
        </View>

        <View className="mt-8 gap-6">
          {PARAGRAPHS.map((key) => (
            <Text key={key} className={BODY}>
              {t(key)}
            </Text>
          ))}
        </View>

        <View className="mt-10 border-t border-border pt-8">
          <Text variant="display" className="text-xl leading-8 tracking-normal text-foreground">
            <Text variant="display" className="text-xl leading-8 tracking-normal text-info">
              {t('AboutWavy.closingLead')}
            </Text>{' '}
            {t('AboutWavy.closing')}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
