// Konfigurasi Expo. Warna diambil dari src/theme/tokens.js supaya tidak ada hex di luar file theme.
const { colors } = require('./src/theme/tokens');

module.exports = {
  expo: {
    name: 'Wavy',
    slug: 'wavy-mobile',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'wavy',
    userInterfaceStyle: 'light',
    backgroundColor: colors.background,
    ios: {
      supportsTablet: false,
    },
    android: {
      adaptiveIcon: {
        backgroundColor: colors.primary,
        foregroundImage: './assets/images/android-icon-foreground.png',
        backgroundImage: './assets/images/android-icon-background.png',
        monochromeImage: './assets/images/android-icon-monochrome.png',
      },
      predictiveBackGestureEnabled: false,
    },
    web: {
      bundler: 'metro',
      output: 'single',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      [
        'expo-splash-screen',
        {
          // = warna dasar latar login web (tokens.backdrop), lanjut mulus ke AnimatedSplash
          backgroundColor: colors.backdrop,
          image: './assets/images/splash-icon.png',
          imageWidth: 96,
        },
      ],
      'expo-secure-store',
      'expo-font',
    ],
    // Base URL API dibaca app lewat expo-constants (src/lib/api.ts). Isi EXPO_PUBLIC_API_URL di .env,
    // mis. http://192.168.1.10:1420/api/v1 (IP laptop di jaringan yang sama dengan HP).
    // EXPO_PUBLIC_WEB_URL = alamat website Wavy (mis. http://192.168.1.10:3000) untuk membuka peta kursi
    // kategori bertipe seat, yang belum bisa dipilih di app (src/lib/seat-category.ts).
    extra: {
      apiUrl: process.env.EXPO_PUBLIC_API_URL ?? '',
      webUrl: process.env.EXPO_PUBLIC_WEB_URL ?? '',
      supportUrl: process.env.EXPO_PUBLIC_SUPPORT_URL ?? '',
    },
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
  },
};
