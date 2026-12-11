import { Image, type ImageSource } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentRef, type ComponentType } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LoginBackdrop } from '@/components/brand/login-backdrop';
import { COMPOSITION_HEIGHT, EnterComposition } from '@/components/onboarding/compositions';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { colors } from '@/theme/tokens';

// Onboarding pertama kali buka app. Alur & perilaku mengikuti SWMS: 3 slide geser, segmen progres,
// "Lewati" di kanan atas (kecuali slide terakhir), tombol besar "Lanjut" → "Mulai" (ke login).
// Slide 1 & 2 = ilustrasi penuh layar (assets/images/onboarding/onboarding-N.png, cover + tengah, ikut bergeser
// bersama slidenya) dengan teks rata tengah di atasnya: slide 1 di bawah ilustrasi, slide 2 di tengah layar.
// Slide 3 = latar login web (login-otp.png), sama dengan splash, tidak ikut bergeser, dengan komposisi UI di tengah.

/** Teks slide; fungsi supaya dibaca saat render (ikut bahasa aktif). */
interface ArtCopy {
  kicker?: string;
  title: string;
  /** baris kedua judul, pink terang */
  accent?: string;
  body: string;
}

type Slide = {
  key: 'slide1' | 'slide2' | 'slide3';
  copy: () => ArtCopy;
  /** label tombol lanjut khusus slide ini */
  next?: () => string;
} & (
  | {
      illustration: ImageSource | number;
      /** posisi teks: di bawah ilustrasi (area gelombang) atau di tengah layar */
      placement: 'bottom' | 'center';
      Composition?: undefined;
    }
  | { illustration?: undefined; placement?: undefined; Composition: ComponentType<{ active: boolean }> }
);

// Semua slide berada di atas latar berwarna (ilustrasi atau LoginBackdrop pink), jadi teks, segmen progres,
// dan tombol memakai satu set warna terang.
const SLIDES: Slide[] = [
  {
    key: 'slide1',
    illustration: require('../../../assets/images/onboarding/onboarding-1.png'),
    placement: 'bottom',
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
    placement: 'center',
    copy: () => ({ title: t('Onboarding.slide2.title'), body: t('Onboarding.slide2.body') }),
    next: () => t('Onboarding.slide2.next'),
  },
  {
    key: 'slide3',
    Composition: EnterComposition,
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

export function Onboarding({ onSkip, onStart }: { onSkip: () => void; onStart: () => void }) {
  const { width, height } = useWindowDimensions();
  // Ukuran mengikuti layar (setara clamp() di web): judul dari lebar, ilustrasi dari tinggi,
  // supaya HP kecil tidak penuh sesak dan HP besar tetap lega.
  const titleSize = Math.round(clamp(26, width * 0.08, 32));
  // judul slide ilustrasi sedikit lebih kecil (dua baris rata tengah) supaya tidak menutupi tokoh
  const heroTitleSize = Math.round(clamp(24, width * 0.072, 30));
  const artScale = clamp(0.72, (height - 360) / 400, 1);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const last = SLIDES.length - 1;

  function onScrollEnd(event: NativeSyntheticEvent<NativeScrollEvent>) {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  }

  function goTo(next: number) {
    scroller.current?.scrollTo({ x: next * width, animated: true });
    setIndex(next);
  }

  return (
    <Animated.View
      entering={FadeIn.duration(200).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(200).reduceMotion(ReduceMotion.System)}
      style={[StyleSheet.absoluteFill, { zIndex: 10 }]}>
      <StatusBar style="light" />
      <LoginBackdrop />
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}>
        {SLIDES.map((slide, slideIndex) => {
          const isLast = slideIndex === last;
          const { Composition, illustration } = slide;
          const art = slide.copy();
          return (
            <View key={slide.key} style={{ width, flex: 1 }}>
              {illustration ? (
                // ilustrasi penuh layar: cover + tengah, tokoh & tiket di tengah gambar tetap utuh
                <Image
                  source={illustration}
                  contentFit="cover"
                  contentPosition="center"
                  transition={0}
                  accessible={false}
                  style={StyleSheet.absoluteFill}
                />
              ) : null}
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
                    {!isLast ? (
                      <Pressable accessibilityRole="button" onPress={onSkip} hitSlop={12} className="active:opacity-70">
                        <Text className={cn('font-sans-semibold text-sm underline', TEXT)}>{t('Onboarding.skip')}</Text>
                      </Pressable>
                    ) : (
                      <View />
                    )}
                  </View>

                  {Composition ? (
                    /* Ilustrasi diskalakan utuh (bukan dipotong) mengikuti tinggi layar; tinggi slot ikut mengecil
                     supaya ruang yang dilepas benar-benar dipakai teks & tombol. */
                    <View style={{ height: COMPOSITION_HEIGHT * artScale }} className="items-center justify-center">
                      <View style={{ width: '100%', height: COMPOSITION_HEIGHT, transform: [{ scale: artScale }] }}>
                        <Composition active={index === slideIndex} />
                      </View>
                    </View>
                  ) : null}

                  {illustration ? (
                    // bottom: di bawah ilustrasi (area gelombang), di bawah wajah tokoh & tiket; center: tengah layar
                    <View
                      className={cn(
                        'items-center gap-3 px-2',
                        slide.placement === 'center' ? 'flex-1 justify-center' : 'mt-auto pb-3'
                      )}>
                      {art.kicker ? (
                        <Text variant="label" style={ON_ART_SHADOW} className={cn('text-center text-[11px]', MUTED)}>
                          {art.kicker}
                        </Text>
                      ) : null}
                      <Text
                        variant="display"
                        accessibilityRole="header"
                        style={[
                          ON_ART_SHADOW,
                          { fontSize: heroTitleSize, lineHeight: Math.round(heroTitleSize * 1.2) },
                        ]}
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
                  ) : (
                    <View className="gap-1.5">
                      <Text variant="label" className={cn('text-[11px]', MUTED)}>
                        {art.kicker}
                      </Text>
                      <Text
                        variant="display"
                        accessibilityRole="header"
                        style={{ fontSize: titleSize, lineHeight: Math.round(titleSize * 1.15) }}
                        className={cn('tracking-tighter', TEXT)}>
                        {art.title}
                      </Text>
                      <Text className={cn('text-sm leading-5', MUTED)}>{art.body}</Text>
                    </View>
                  )}

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => (isLast ? onStart() : goTo(slideIndex + 1))}
                    className="min-h-[52px] items-center justify-center rounded-xl bg-primary-foreground active:opacity-80">
                    <Text className="font-sans-bold text-base text-info">
                      {isLast ? t('Onboarding.start') : (slide.next?.() ?? t('Onboarding.next'))}
                    </Text>
                  </Pressable>
                </View>
              </SafeAreaView>
            </View>
          );
        })}
      </ScrollView>
    </Animated.View>
  );
}
