import { Eye, EyeOff } from 'lucide-react-native';
import { forwardRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { MAX_FONT_SCALE, Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  hint?: string;
  className?: string;
  /** field kata sandi: isi disembunyikan, dengan tombol mata untuk menampilkan/menyembunyikan */
  password?: boolean;
}

/** Field teks: label di atas, border input, radius 8, error merah di bawah. */
export const Input = forwardRef<ComponentRef<typeof TextInput>, InputProps>(function Input(
  { label, error, hint, className, editable = true, password = false, ...props },
  ref
) {
  const [visible, setVisible] = useState(false);
  return (
    <View className={cn('gap-1.5', className)}>
      {label ? <Text className="font-sans-medium text-foreground">{label}</Text> : null}
      <View className="justify-center">
        <TextInput
          ref={ref}
          editable={editable}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          placeholderTextColor={colors['muted-foreground']}
          accessibilityLabel={label}
          className={cn(
            'min-h-12 rounded-lg border bg-background px-4 font-sans text-base text-foreground',
            error ? 'border-destructive' : 'border-input',
            !editable && 'bg-muted text-muted-foreground',
            password && 'pr-12'
          )}
          {...props}
          {...(password ? { secureTextEntry: !visible, autoCapitalize: 'none' as const, autoCorrect: false } : null)}
        />
        {password ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(visible ? 'Common.hidePassword' : 'Common.showPassword')}
            onPress={() => setVisible((v) => !v)}
            hitSlop={8}
            className="absolute right-3 h-8 w-8 items-center justify-center rounded-full active:bg-muted">
            {visible ? (
              <EyeOff color={colors['muted-foreground']} size={20} />
            ) : (
              <Eye color={colors['muted-foreground']} size={20} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text className="text-xs text-destructive" accessibilityRole="alert">
          {error}
        </Text>
      ) : hint ? (
        <Text className="text-xs text-muted-foreground">{hint}</Text>
      ) : null}
    </View>
  );
});
