import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Fragment } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { getTermsParts, type TermsBlock } from '@/content/terms';
import { getLocale, t } from '@/i18n';
import { colors } from '@/theme/tokens';

// Syarat dan Ketentuan di dalam app: satu dokumen legal panjang (Kreator Event + Pembeli) yang dibaca dengan scroll.
// Header tinggi (kembali 28px + judul 26px) tetap di atas; isi satu kolom px-7, rata kiri, garis pemisah antarbagian.
// Isi sama dengan halaman /terms di web.
const BODY = 'text-base leading-[26px] text-foreground/80';

/** Nomor/huruf di kolom tetap, isi di kolom sendiri: baris lanjutan sejajar dengan awal teks, bukan nomor. */
function Marker({ children }: { children: string }) {
  return <Text className={`w-7 font-sans-medium ${BODY}`}>{children}</Text>;
}

function Blocks({ blocks }: { blocks: TermsBlock[] }) {
  return blocks.map((b, i) => {
    if (b.type === 'ol') {
      return (
        <View key={i} className="gap-5">
          {b.items.map((item, j) => (
            <View key={j} className="flex-row">
              <Marker>{`${j + 1}.`}</Marker>
              <View className="flex-1 gap-3">
                <Text className={BODY}>{item.text}</Text>
                {item.sub?.map((s, k) => (
                  <View key={k} className="flex-row pl-1">
                    <Marker>{`${String.fromCharCode(97 + k)}.`}</Marker>
                    <Text className={`flex-1 ${BODY}`}>{s}</Text>
                  </View>
                ))}
                {item.paras?.map((s, k) => (
                  <Text key={k} className={BODY}>
                    {s}
                  </Text>
                ))}
              </View>
            </View>
          ))}
        </View>
      );
    }
    if (b.type === 'h') {
      return (
        <Text key={i} className="font-sans-bold text-base leading-[26px] text-foreground">
          {b.text}
        </Text>
      );
    }
    return (
      <Text key={i} className={b.type === 'strong' ? `font-sans-bold ${BODY} text-foreground` : BODY}>
        {b.text}
      </Text>
    );
  });
}

function TermsHeader() {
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
          minimumFontScale={0.75}>
          {t('Account.terms')}
        </Text>
      </View>
    </SafeAreaView>
  );
}

export default function TermsScreen() {
  const insets = useSafeAreaInsets();
  const parts = getTermsParts(getLocale());
  return (
    <View className="flex-1 bg-background">
      <TermsHeader />
      <ScrollView
        contentContainerClassName="w-full max-w-[720px] self-center px-7 pt-8"
        contentContainerStyle={{ paddingBottom: insets.bottom + 48 }}>
        {parts.map((part, i) => (
          <Fragment key={part.title}>
            {i > 0 && <View className="my-10 h-px bg-border" />}
            <View className="gap-6">
              <Text variant="display" className="text-[34px] leading-[42px] text-foreground/85">
                {part.title}
              </Text>
              <Blocks blocks={part.intro} />
              {part.sections.map((s) => (
                <View key={s.title} className="gap-5 pt-4">
                  <Text variant="display" className="text-2xl leading-8">
                    {s.title}
                  </Text>
                  <Blocks blocks={s.blocks} />
                </View>
              ))}
            </View>
          </Fragment>
        ))}
      </ScrollView>
    </View>
  );
}
