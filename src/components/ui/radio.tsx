import { View } from 'react-native';

import { cn } from '@/lib/cn';

/** Radio bulat: terpilih = garis & titik biru, tidak terpilih = garis abu muda. */
export function Radio({ checked }: { checked: boolean }) {
  return (
    <View
      className={cn(
        'h-5 w-5 items-center justify-center rounded-full border-2',
        checked ? 'border-info' : 'border-input'
      )}>
      {checked ? <View className="h-2.5 w-2.5 rounded-full bg-info" /> : null}
    </View>
  );
}

/** Garis abu horizontal di tengah atas bottom sheet (penanda bisa digeser). */
export function SheetHandle() {
  return <View className="mb-2 mt-3 h-1 w-10 self-center rounded-full bg-input" accessible={false} />;
}
