import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

/**
 * Tujuan kembali login Google (wavy://auth/google, exp://.../--/auth/google). Token dibaca oleh layar masuk lewat
 * WebBrowser.openAuthSessionAsync; bila sistem (Android) ikut membuka tautan ini sebagai layar, langsung kembali.
 */
export default function GoogleReturn() {
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);
  return <View className="flex-1 bg-background" />;
}
