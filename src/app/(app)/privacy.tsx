import { router } from 'expo-router';
import { ArrowLeft, ChevronDown } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/text';
import { getPrivacySections, splitBold, type PrivacyBlock } from '@/content/privacy';
import { getLocale, t } from '@/i18n';
import { colors } from '@/theme/tokens';

// Kebijakan Privasi di dalam app: isi sama dengan halaman /privacy di web. Header sama dengan Syarat dan Ketentuan
// (kembali + judul), lalu "Daftar Isi" yang bisa dibuka-tutup; memilih bagian menutupnya dan menggulir ke bagian
// itu. Artikel satu kolom px-6, teks 15/24 supaya ringkas tetapi nyaman dibaca di HP.
const BODY = 'text-[15px] leading-6 text-foreground/80';

function Rich({ text, className = BODY }: { text: string; className?: string }) {
  return (
    <Text className={className}>
      {splitBold(text).map((s, i) =>
        s.bold ? (
          <Text key={i} className="font-sans-semibold text-foreground">
            {s.text}
          </Text>
        ) : (
          s.text
        )
      )}
    </Text>
  );
}

/** Nomor/poin di kolom tetap supaya baris lanjutan sejajar dengan awal teks. */
function Marker({ children, bold }: { children: string; bold?: boolean }) {
  return <Text className={`w-6 ${bold ? 'font-sans-semibold text-foreground' : ''} ${BODY}`}>{children}</Text>;
}

function Bullets({ items }: { items: string[] }) {
  return (
    <View className="gap-2">
      {items.map((x, k) => (
        <View key={k} className="flex-row">
          <Marker>•</Marker>
          <View className="flex-1">
            <Rich text={x} />
          </View>
        </View>
      ))}
    </View>
  );
}

function Blocks({ blocks }: { blocks: PrivacyBlock[] }) {
  return blocks.map((b, i) => {
    if (b.type === 'p') return <Rich key={i} text={b.text} />;
    if (b.type === 'ul') return <Bullets key={i} items={b.items} />;
    if (b.type === 'contact')
      return (
        <View key={i}>
          {b.lines.map((line, j) => (
            <Text key={j} className={j === 0 ? `font-sans-semibold ${BODY} text-foreground` : BODY}>
              {line}
            </Text>
          ))}
        </View>
      );
    return (
      <View key={i} className="gap-4">
        {b.items.map((it, j) => (
          <View key={j} className="flex-row">
            <Marker bold>{`${j + 1}.`}</Marker>
            <View className="flex-1 gap-2">
              {it.title ? (
                <Text className={`font-sans-semibold ${BODY} text-foreground`}>{it.title}</Text>
              ) : null}
              {it.text ? <Rich text={it.text} /> : null}
              {it.bullets ? <Bullets items={it.bullets} /> : null}
            </View>
          </View>
        ))}
      </View>
    );
  });
}

function PrivacyHeader() {
  return (
    <SafeAreaView edges={['top']} className="border-b border-border bg-background">
      <View className="h-[84px] flex-row items-center gap-3 px-6">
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
          {t('Account.privacy')}
        </Text>
      </View>
    </SafeAreaView>
  );
}

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  const sections = getPrivacySections(getLocale());
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  // posisi tiap bagian di dalam ScrollView (diisi onLayout), untuk menggulir dari daftar isi
  const offsets = useRef<Record<string, number>>({});
  const sectionsTop = useRef(0);
  const [tocOpen, setTocOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  return (
    <View className="flex-1 bg-background">
      <PrivacyHeader />
      <ScrollView
        ref={scroll}
        contentContainerClassName="w-full max-w-[720px] self-center px-6 pt-6"
        contentContainerStyle={{ paddingBottom: insets.bottom + 48 }}>
        <View className="overflow-hidden rounded-lg border border-border">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: tocOpen }}
            onPress={() => setTocOpen((v) => !v)}
            className="min-h-12 flex-row items-center justify-between gap-3 px-4 active:bg-muted">
            <Text className="font-sans-bold text-sm text-foreground">{t('Privacy.toc')}</Text>
            <View style={{ transform: [{ rotate: tocOpen ? '180deg' : '0deg' }] }}>
              <ChevronDown color={colors.foreground} size={18} strokeWidth={2} />
            </View>
          </Pressable>
          {tocOpen ? (
            <View className="border-t border-border py-1">
              {sections.map((s, i) => (
                <Pressable
                  key={s.id}
                  accessibilityRole="link"
                  onPress={() => {
                    // tutup dulu (tinggi daftar isi berubah), gulir setelah tata letak bagian diperbarui
                    setTocOpen(false);
                    setPending(s.id);
                  }}
                  className="flex-row gap-3 px-4 py-2.5 active:bg-muted">
                  <Text className="w-6 text-sm leading-5 text-muted-foreground">{`${i + 1}.`}</Text>
                  <Text className="flex-1 text-sm leading-5 text-muted-foreground">{s.title}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <View
          className="mt-8 gap-10"
          onLayout={(e) => {
            // wadah bergeser saat daftar isi ditutup: posisi baru sudah final, baru gulir ke bagian yang dipilih
            sectionsTop.current = e.nativeEvent.layout.y;
            if (!pending) return;
            const y = offsets.current[pending];
            setPending(null);
            if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, sectionsTop.current + y - 16), animated: true });
          }}>
          {sections.map((s, i) => (
            <View
              key={s.id}
              className="gap-4"
              onLayout={(e) => {
                // y relatif ke wadah bagian
                offsets.current[s.id] = e.nativeEvent.layout.y;
              }}>
              <Text variant="display" className="text-lg leading-7 tracking-normal text-foreground">
                <Text variant="display" className="text-lg leading-7 tracking-normal text-info">{`${i + 1}. `}</Text>
                {s.title}
              </Text>
              <Blocks blocks={s.blocks} />
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
