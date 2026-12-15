import { Pressable, ScrollView, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';

export const ACTIVITY_TABS = ['purchases', 'transfers', 'reservations', 'refunds'] as const;
export type ActivityTab = (typeof ACTIVITY_TABS)[number];

/** Tab horizontal (bisa digeser bila tidak muat): aktif = teks biru + garis bawah biru, lainnya abu. */
export function ActivityTabs({ value, onChange }: { value: ActivityTab; onChange: (tab: ActivityTab) => void }) {
  return (
    <View className="border-b border-border bg-background">
      <ScrollView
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
              className="px-3 pt-3 active:opacity-70">
              <Text
                className={cn(
                  'pb-2.5 text-sm leading-5',
                  active ? 'font-sans-semibold text-info' : 'font-sans-medium text-muted-foreground'
                )}>
                {t(`TicketActivities.tabs.${tab}`)}
              </Text>
              <View className={cn('h-[3px] rounded-full', active ? 'bg-info' : 'bg-transparent')} />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
