import { Image, type ImageSource } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useRef, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LoginBackdrop } from '@/components/brand/login-backdrop';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

// Onboarding pertama kali buka app. Alur & perilaku mengikuti SWMS: 3 slide (pindah hanya lewat tombol, tidak bisa digeser), segmen progres,
// "Skip" di kanan atas semua slide (masuk sebagai tamu ke Beranda), tombol besar "Continue";
// slide terakhir: "Sign Up" + "Log In" (ke /login).
// Tiap slide = ilustrasi penuh layar (assets/images/onboarding/onboarding-N.png, cover + tengah, ikut bergeser
// bersama slidenya) dengan teks rata tengah di bagian bawah ilustrasi (area gelombang).

/** Teks slide; fungsi supaya dibaca saat render (ikut bahasa aktif). */
interface ArtCopy {
  kicker?: string;
  title: string;
  /** baris kedua judul, pink terang */
  accent?: string;
  body: string;
}

interface Slide {
  key: 'slide1' | 'slide2' | 'slide3';
  illustration: ImageSource | number;
  copy: () => ArtCopy;
  /** label tombol lanjut khusus slide ini */
  next?: () => string;
}

// Semua slide berada di atas ilustrasi berwarna, jadi teks, segmen progres, dan tombol memakai satu set warna terang.
const SLIDES: Slide[] = [
  {
    key: 'slide1',
    illustration: require('../../../assets/images/onboarding/onboarding-1.png'),
    copy: () => ({
      kicker: t('Onboarding.slide1.kicker'),
      title: t('Onboarding.slide1.title'),
      accent: t('Onboarding.slide1.titleAccent'),
      body: t('Onboarding.slide1.body'),
    }),
  },
  {
    key: 'slide2',
    illustration: require('../../../assets/images/onboarding/onboarding-2.png'),
    copy: () => ({ title: t('Onboarding.slide2.title'), body: t('Onboarding.slide2.body') }),
    next: () => t('Onboarding.slide2.next'),
  },
  {
    key: 'slide3',
    illustration: require('../../../assets/images/onboarding/onboarding-3.png'),
    copy: () => ({
      kicker: t('Onboarding.slide3.kicker'),
      title: t('Onboarding.slide3.title'),
      body: t('Onboarding.slide3.body'),
    }),
  },
];

const TEXT = 'text-primary-foreground';
const MUTED = 'text-primary-foreground/90';

// bayangan teks tipis (navy Wavy, 45%) supaya teks putih & pink tetap terbaca di atas ilustrasi yang terang,
// tanpa menambah lapisan gelap yang menutupi gambar
const ON_ART_SHADOW = {
  textShadowColor: `${colors.foreground}73`,
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 8,
};

const clamp = (min: number, value: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * `onSkip` = tutup onboarding; tamu langsung berada di Beranda di balik overlay ini.
 * `onStart` = tutup onboarding lalu buka /login. Sign Up & Log In sama-sama memakainya karena daftar dan
 * masuk customer adalah satu alur di /login (email → OTP → akun baru isi nama).
 */
export function Onboarding({ onSkip, onStart }: { onSkip: () => void; onStart: () => void }) {
  const { width } = useWindowDimensions();
  // Judul mengikuti lebar layar (setara clamp() di web): dua baris rata tengah, tidak menutupi ilustrasi.
  const heroTitleSize = Math.round(clamp(24, width * 0.072, 30));
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const last = SLIDES.length - 1;

  function goTo(next: number) {
    scroller.current?.scrollTo({ x: next * width, animated: true });
  }

  return (
    <Animated.View
      entering={FadeIn.duration(200).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(200).reduceMotion(ReduceMotion.System)}
      style={[StyleSheet.absoluteFill, { zIndex: 10 }]}>
      <StatusBar style="light" />
      <LoginBackdrop />
      {/* tidak bisa digeser manual: pindah slide hanya lewat tombol Continue */}
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        bounces={false}
        showsHorizontalScrollIndicator={false}>
        {SLIDES.map((slide, slideIndex) => {
          const isLast = slideIndex === last;
          const art = slide.copy();
          return (
            <View key={slide.key} style={{ width, flex: 1 }}>
              {/* ilustrasi penuh layar: cover + tengah, bagian penting di tengah gambar tetap utuh */}
              <Image
                source={slide.illustration}
                contentFit="cover"
                contentPosition="center"
                transition={0}
                accessible={false}
                style={StyleSheet.absoluteFill}
              />
              {/* padding di View dalam, bukan di SafeAreaView: SafeAreaView memakai padding untuk inset
                  sehingga px/pb dari className tertimpa (di web inset 0 → konten menempel ke tepi). */}
              <SafeAreaView edges={['top', 'bottom', 'left', 'right']} className="flex-1">
                <View className="flex-1 justify-between gap-4 px-5 pb-3">
                  <View className="flex-row items-center justify-between gap-4 pt-3">
                    <View
                      className="flex-row gap-1.5"
                      accessible
                      accessibilityLabel={t('Onboarding.progress', { step: slideIndex + 1, total: SLIDES.length })}>
                      {SLIDES.map((s, segment) => (
                        <View
                          key={s.key}
                          className={cn(
                            'h-2.5 w-7 rounded-full border-2',
                            segment <= slideIndex
                              ? 'border-primary-foreground bg-primary-foreground'
                              : 'border-primary-foreground/70 bg-primary-foreground/10'
                          )}
                        />
                      ))}
                    </View>
                    {/* Skip di semua slide (termasuk terakhir): tutup onboarding, tamu langsung ke Beranda */}
                    <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={12} className="active:opacity-70">
                      <Text className={cn('font-sans-semibold text-sm underline', TEXT)}>{t('Onboarding.skip')}</Text>
                    </Pressable>
                  </View>

                  {/* teks di bagian bawah ilustrasi (area gelombang), di bawah tokoh, tiket & gerbang QR */}
                  <View className="mt-auto items-center gap-3 px-2 pb-3">
                    {art.kicker ? (
                      <Text variant="label" style={ON_ART_SHADOW} className={cn('text-center text-[11px]', MUTED)}>
                        {art.kicker}
                      </Text>
                    ) : null}
                    <Text
                      variant="display"
                      accessibilityRole="header"
                      style={[ON_ART_SHADOW, { fontSize: heroTitleSize, lineHeight: Math.round(heroTitleSize * 1.2) }]}
                      className={cn('text-center font-display', TEXT)}>
                      {art.title}
                      {art.accent ? (
                        <>
                          {'\n'}
                          <Text variant="display" className="font-display text-primary-bright">
                            {art.accent}
                          </Text>
                        </>
                      ) : null}
                    </Text>
                    <Text
                      style={ON_ART_SHADOW}
                      className={cn('max-w-[340px] text-center text-[15px] leading-6', MUTED)}>
                      {art.body}
                    </Text>
                  </View>

                  {isLast ? (
                    // slide terakhir: dua tombol sama lebar; keduanya ke /login (daftar & masuk satu alur, lihat atas)
                    <View className="flex-row gap-3">
                      <Pressable
                        accessibilityRole="button"
                        onPress={onStart}
                        className="min-h-[52px] flex-1 items-center justify-center rounded-xl border-2 border-info bg-primary-foreground active:opacity-80">
                        <Text className="font-sans-bold text-base text-info">{t('Onboarding.signUp')}</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={onStart}
                        className="min-h-[52px] flex-1 items-center justify-center rounded-xl border-2 border-info bg-info active:opacity-80">
                        <Text className="font-sans-bold text-base text-info-foreground">{t('Onboarding.logIn')}</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => goTo(slideIndex + 1)}
                      className="min-h-[52px] items-center justify-center rounded-xl bg-primary-foreground active:opacity-80">
                      <Text className="font-sans-bold text-base text-info">
                        {slide.next?.() ?? t('Onboarding.next')}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </SafeAreaView>
            </View>
          );
        })}
      </ScrollView>
    </Animated.View>
  );
}
