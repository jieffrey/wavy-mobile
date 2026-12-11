import { BadgeCheck } from 'lucide-react-native';
import { View } from 'react-native';

import { Piece } from '@/components/onboarding/piece';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { colors } from '@/theme/tokens';

// Komposisi animasi slide onboarding 3 (slide 1 & 2 memakai ilustrasi penuh layar). Tinggi dasar 250;
// onboarding.tsx menskalakannya lagi sesuai tinggi layar. Ilustrasi saja: tiket QR dekoratif, bukan data.
export const COMPOSITION_HEIGHT = 250;

const QR_ROWS = ['1110111', '1010001', '1110101', '0001010', '1101011', '1001101', '1110110'];

function DecorativeQr() {
  return (
    <View className="gap-1" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {QR_ROWS.map((row, r) => (
        <View key={r} className="flex-row gap-1">
          {row.split('').map((cell, c) => (
            <View key={c} className={cell === '1' ? 'h-3.5 w-3.5 rounded-sm bg-foreground' : 'h-3.5 w-3.5'} />
          ))}
        </View>
      ))}
    </View>
  );
}

// 03 · masuk: tiket berperforasi pop, stempel "Valid" jatuh dan melayang.
export function EnterComposition({ active }: { active: boolean }) {
  return (
    <View style={{ height: COMPOSITION_HEIGHT }} className="w-full items-center justify-center">
      <Piece active={active} delay={100} rotate={-4}>
        <View className="w-56 overflow-hidden rounded-xl border border-border bg-surface">
          <View className="flex-row items-center justify-between px-4 py-3">
            <Text variant="label">{t('Onboarding.slide3.gate')}</Text>
            <View className="h-2 w-2 rounded-full bg-primary" />
          </View>
          {/* garis perforasi dengan dua takik */}
          <View className="flex-row items-center">
            <View className="-ml-3 h-6 w-6 rounded-full bg-background" />
            <View className="mx-1 flex-1 border-t border-dashed border-input" />
            <View className="-mr-3 h-6 w-6 rounded-full bg-background" />
          </View>
          <View className="items-center p-4">
            <DecorativeQr />
          </View>
        </View>
      </Piece>
      <Piece
        active={active}
        motion="drop"
        delay={760}
        drift
        rotate={-10}
        style={{ position: 'absolute', right: 0, bottom: 10 }}>
        <View className="flex-row items-center gap-2 rounded-full bg-success px-4 py-2.5">
          <BadgeCheck color={colors['primary-foreground']} size={18} />
          <Text variant="display" className="text-lg text-primary-foreground">
            {t('Onboarding.slide3.valid')}
          </Text>
        </View>
      </Piece>
    </View>
  );
}
