import * as Linking from 'expo-linking';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';

// Format teks jawaban FAQ (dari i18n): paragraf dipisah baris kosong; blok yang setiap barisnya berawalan
// "- " dirender sebagai daftar bernomor (nomor dibuat otomatis, indentasi menggantung); alamat email di
// mana pun menjadi link mailto.
const EMAIL = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/;
const BODY = 'text-sm leading-[21px] text-foreground';

function RichText({ text, className = BODY }: { text: string; className?: string }) {
  // split dengan grup tangkap: indeks ganjil = alamat email
  const parts = text.split(EMAIL);
  return (
    <Text className={className}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <Text
            key={i}
            accessibilityRole="link"
            onPress={() => Linking.openURL(`mailto:${part}`).catch(() => {})}
            className="font-sans-semibold text-sm text-info underline">
            {part}
          </Text>
        ) : (
          part
        )
      )}
    </Text>
  );
}

function OrderedList({ items }: { items: string[] }) {
  return (
    <View className="gap-1.5" accessibilityRole="list">
      {items.map((item, i) => (
        <View key={i} className="flex-row">
          <Text className={`w-6 ${BODY}`}>{i + 1}.</Text>
          <View className="flex-1">
            <RichText text={item} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function FaqAnswer({ source }: { source: string }) {
  const blocks = source.split(/\n\s*\n/).filter((b) => b.trim());
  return (
    <View className="gap-3">
      {blocks.map((block, i) => {
        const lines = block.split('\n').filter((l) => l.trim());
        if (lines.every((l) => l.startsWith('- '))) return <OrderedList key={i} items={lines.map((l) => l.slice(2))} />;
        return <RichText key={i} text={block} />;
      })}
    </View>
  );
}
