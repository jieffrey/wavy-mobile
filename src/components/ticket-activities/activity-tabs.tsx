import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { type LayoutChangeEvent, Pressable, ScrollView, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

export const ACTIVITY_TABS = ['purchases', 'transfers', 'reservations', 'refunds'] as const;
export type ActivityTab = (typeof ACTIVITY_TABS)[number];

const SLIDE = { duration: 260, reduceMotion: ReduceMotion.System } as const;

/**
 * Tab horizontal ala LOKET X (bisa digeser bila tidak muat): teks besar, aktif biru + garis bawah tebal yang
 * meluncur halus ke tab yang dipilih; tab aktif digeser supaya selalu terlihat.
 */
export function ActivityTabs({ value, onChange }: { value: ActivityTab; onChange: (tab: ActivityTab) => void }) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [layouts, setLayouts] = useState<Partial<Record<ActivityTab, { x: number; width: number }>>>({});
  const x = useSharedValue(0);
  const width = useSharedValue(0);

  useEffect(() => {
    const l = layouts[value];
    if (!l) return;
    // posisi awal tanpa animasi, perpindahan berikutnya meluncur
    const first = width.get() === 0;
    x.set(first ? l.x : withTiming(l.x, SLIDE));
    width.set(first ? l.width : withTiming(l.width, SLIDE));
    scroll.current?.scrollTo({ x: Math.max(0, l.x - 24), animated: true });
  }, [value, layouts, x, width]);

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], width: width.value }));

  const onTabLayout = (tab: ActivityTab) => (e: LayoutChangeEvent) => {
    const { x: lx, width: lw } = e.nativeEvent.layout;
    setLayouts((prev) => (prev[tab]?.x === lx && prev[tab]?.width === lw ? prev : { ...prev, [tab]: { x: lx, width: lw } }));
  };

  return (
    <View className="border-b border-border bg-background">
      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="px-2"
        accessibilityRole="tablist">
        {ACTIVITY_TABS.map((tab) => {
          const active = tab === value;
          return (
            <Pressable
              key={tab}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(tab)}
              onLayout={onTabLayout(tab)}
              className="px-4 pb-4 pt-4 active:opacity-70">
              <Text
                className={cn(
                  'text-[17px] leading-6 tracking-wide',
                  active ? 'font-sans-semibold text-info' : 'font-sans-medium text-muted-foreground'
                )}>
                {t(`TicketActivities.tabs.${tab}`)}
              </Text>
            </Pressable>
          );
        })}
        {/* garis bawah aktif selebar tab (termasuk padding), seperti LOKET X */}
        <Animated.View
          style={[
            { position: 'absolute', bottom: 0, left: 0, height: 4, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: colors.info },
            indicator,
          ]}
        />
      </ScrollView>
    </View>
  );
}
