import { Fragment } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackHeader } from '@/components/ui/back-header';
import { Text } from '@/components/ui/text';
import { getTermsParts, type TermsBlock } from '@/content/terms';
import { getLocale, t } from '@/i18n';

// Syarat dan Ketentuan di dalam app: satu dokumen legal panjang (Pembeli + Kreator Event) yang dibaca
// dengan scroll, header (kembali + judul) tetap di atas, satu kolom px-7, garis pemisah antarbagian, teks rata kanan-kiri. Isi sama dengan halaman /terms di web.
const BODY = 'text-[15px] leading-6 text-justify';

function Marker({ children }: { children: string }) {
  return <Text className="w-7 font-sans-medium text-[15px] leading-6">{children}</Text>;
}

function Blocks({ blocks }: { blocks: TermsBlock[] }) {
  return blocks.map((b, i) => {
    if (b.type === 'ol') {
      return (
        <View key={i} className="gap-3">
          {b.items.map((item, j) => (
            <View key={j} className="flex-row">
              <Marker>{`${j + 1}.`}</Marker>
              <View className="flex-1 gap-2">
                <Text className={BODY}>{item.text}</Text>
                {item.sub?.map((s, k) => (
                  <View key={k} className="flex-row">
                    <Marker>{`${String.fromCharCode(97 + k)}.`}</Marker>
                    <Text className={`flex-1 ${BODY}`}>{s}</Text>
                  </View>
                ))}
                {item.paras?.map((s, k) => (
                  <Text key={k} className={`mt-1 ${BODY}`}>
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
        <Text key={i} className="font-sans-bold text-[15px] leading-6">
          {b.text}
        </Text>
      );
    }
    return (
      <Text key={i} className={b.type === 'strong' ? `font-sans-bold ${BODY}` : BODY}>
        {b.text}
      </Text>
    );
  });
}

export default function TermsScreen() {
  const insets = useSafeAreaInsets();
  const parts = getTermsParts(getLocale());
  return (
    <View className="flex-1 bg-background">
      <BackHeader title={t('Account.terms')} fallback="/profile" />
      <ScrollView
        contentContainerClassName="w-full max-w-[720px] self-center px-7 pt-6"
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <Text className="text-xs text-muted-foreground">{t('Terms.updated')}</Text>

        {parts.map((part, i) => (
          <Fragment key={part.title}>
            {i > 0 ? <View className="my-8 h-px bg-border" /> : <View className="h-5" />}
            <View className="gap-4">
              <Text variant="display" className="text-2xl leading-8">
                {part.title}
              </Text>
              <Blocks blocks={part.intro} />
              {part.sections.map((s) => (
                <View key={s.title} className="gap-3 pt-3">
                  <Text className="font-sans-bold text-[17px] leading-6">{s.title}</Text>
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
