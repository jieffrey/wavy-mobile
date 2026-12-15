import { Check } from 'lucide-react-native';
import { Fragment } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/cn';
import { openWebPage, webPageUrl, type WebPage } from '@/lib/web-links';
import { colors } from '@/theme/tokens';

export interface AgreementLink {
  label: string;
  page: WebPage;
}

/**
 * Kalimat persetujuan dengan tautan di dalamnya: template berisi {nama} (mis. "... {terms} and {privacy}*"),
 * tiap {nama} diganti tautan biru tebal yang membuka halaman legal di web. Urutan tautan mengikuti bahasa.
 */
function RichAgreement({ template, links }: { template: string; links: Record<string, AgreementLink> }) {
  return (
    <Text className="flex-1 text-sm leading-[22px] text-foreground">
      {template.split(/(\{\w+\})/).map((part, i) => {
        const link = /^\{(\w+)\}$/.exec(part);
        const target = link ? links[link[1]] : undefined;
        if (!target) return <Fragment key={i}>{part}</Fragment>;
        const canOpen = !!webPageUrl(target.page);
        return (
          <Text
            key={i}
            accessibilityRole={canOpen ? 'link' : undefined}
            onPress={canOpen ? () => openWebPage(target.page) : undefined}
            suppressHighlighting={false}
            className="font-sans-bold text-info">
            {target.label}
          </Text>
        );
      })}
    </Text>
  );
}

/** Kotak centang persetujuan: kotak di kiri sejajar baris pertama teks yang bisa beberapa baris. */
export function AgreementCheckbox({
  checked,
  onToggle,
  template,
  links = {},
  error,
  disabled,
}: {
  checked: boolean;
  onToggle: () => void;
  template: string;
  links?: Record<string, AgreementLink>;
  error?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      onPress={onToggle}
      disabled={disabled}
      className="flex-row items-start gap-3 py-1 active:opacity-80">
      <View
        className={cn(
          'mt-0.5 h-5 w-5 items-center justify-center rounded border-2',
          checked ? 'border-info bg-info' : error ? 'border-destructive bg-background' : 'border-input bg-background'
        )}>
        {checked ? <Check color={colors['info-foreground']} size={14} strokeWidth={3} /> : null}
      </View>
      <RichAgreement template={template} links={links} />
    </Pressable>
  );
}
