import { useCallback } from 'react';
import { Alert } from 'react-native';

import { LOCALES, t } from '@/i18n';
import { useLocale } from '@/store/locale';

/** Pilih bahasa lewat dialog sistem (menu Beranda & Akun tamu). `returnTo` = layar yang dibuka lagi setelah ganti. */
export function useLanguageChooser(returnTo: string) {
  const { locale, changeLocale } = useLocale();
  return useCallback(() => {
    Alert.alert(t('Menu.chooseLanguage'), undefined, [
      ...LOCALES.map((l) => ({
        text: `${t(`Locale.name.${l}`)}${l === locale ? '  ✓' : ''}`,
        onPress: () => {
          if (l !== locale) changeLocale(l, returnTo);
        },
      })),
      { text: t('Menu.cancel'), style: 'cancel' as const },
    ]);
  }, [locale, changeLocale, returnTo]);
}
