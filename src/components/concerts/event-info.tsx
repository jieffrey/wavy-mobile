import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { MapPin, Megaphone, MessageCircleQuestion, Ticket, TicketCheck, type LucideIcon } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { SeatCategoryNotice } from '@/components/concerts/seat-category-notice';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { deviceStorage } from '@/lib/device-storage';
import { formatIDR } from '@/lib/format';
import { htmlToText } from '@/lib/plain-text';
import { salesWindow } from '@/lib/sales';
import { isSeatCategory } from '@/lib/seat-category';
import { useSession } from '@/store/session';
import { colors } from '@/theme/tokens';
import type { ConcertDetail, TicketCategory } from '@/types/api';

// Lima bagian info event ala LOKET X (detail konser → daftar menu → halaman info per bagian).

export type SectionId = 'sales' | 'seatmap' | 'guide' | 'checkin' | 'faq';

export const SECTIONS: { id: SectionId; icon: LucideIcon; tone: string }[] = [
  { id: 'sales', icon: Ticket, tone: colors.info },
  { id: 'seatmap', icon: MapPin, tone: colors.info },
  { id: 'guide', icon: Megaphone, tone: colors.highlight },
  { id: 'checkin', icon: TicketCheck, tone: colors.info },
  { id: 'faq', icon: MessageCircleQuestion, tone: colors.navy },
];

export const sectionOf = (id: string | undefined) => SECTIONS.find((s) => s.id === id) ?? SECTIONS[0];

/** Kotak ikon berwarna di daftar menu & lembar pilihan bagian. */
export function SectionIcon({ id, size = 20 }: { id: SectionId; size?: number }) {
  const s = sectionOf(id);
  const Icon = s.icon;
  return (
    <View className="h-10 w-10 items-center justify-center rounded-lg bg-muted">
      <Icon color={s.tone} size={size} />
    </View>
  );
}

/**
 * Titik merah "belum dibuka" per bagian, seperti LOKET X: hilang setelah bagian itu dibuka sekali. Disimpan di
 * perangkat per event; dibaca ulang tiap layar detail kembali fokus (setelah pulang dari halaman info).
 */
export function useSeenSections(eventId: string | number | undefined) {
  const key = `wavy.event-info.seen.${eventId ?? ''}`;
  const [seen, setSeen] = useState<SectionId[]>([]);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      deviceStorage
        .get(key)
        .then((raw) => {
          if (!alive) return;
          try {
            setSeen(raw ? (JSON.parse(raw) as SectionId[]) : []);
          } catch {
            setSeen([]);
          }
        })
        .catch(() => undefined);
      return () => {
        alive = false;
      };
    }, [key])
  );
  const markSeen = useCallback(
    (id: SectionId) => {
      deviceStorage
        .get(key)
        .then((raw) => {
          let list: SectionId[] = [];
          try {
            list = raw ? (JSON.parse(raw) as SectionId[]) : [];
          } catch {
            list = [];
          }
          if (list.includes(id)) return;
          const next = [...list, id];
          setSeen(next);
          return deviceStorage.set(key, JSON.stringify(next));
        })
        .catch(() => undefined);
    },
    [key]
  );
  return { seen, markSeen };
}

/** Teks jawaban: paragraf dipisah baris kosong, baris berawalan "- " jadi butir. */
function Answer({ text }: { text: string }) {
  // baris "- " yang berurutan jadi satu daftar berpoin; baris lain jadi paragraf abu-abu
  const groups: { bullet: boolean; lines: string[] }[] = [];
  for (const raw of text.split('\n')) {
    if (!raw.trim()) {
      groups.push({ bullet: false, lines: [] });
      continue;
    }
    const bullet = /^\s*[-•]\s/.test(raw);
    const last = groups[groups.length - 1];
    if (last && last.bullet === bullet && last.lines.length) last.lines.push(raw);
    else groups.push({ bullet, lines: [raw] });
  }
  return (
    <View className="gap-2">
      {groups
        .filter((g) => g.lines.length)
        .map((g, i) =>
          g.bullet ? (
            <View key={i} className="gap-1 pl-1">
              {g.lines.map((l, k) => (
                <View key={k} className="flex-row gap-2">
                  <Text className="text-[13px] leading-5 text-muted-foreground">•</Text>
                  <Text className="flex-1 text-[13px] leading-5 text-muted-foreground">{l.replace(/^\s*[-•]\s+/, '')}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text key={i} className="text-[13px] leading-5 text-muted-foreground">
              {g.lines.join('\n')}
            </Text>
          ),
        )}
    </View>
  );
}

function QA({ q, a, children }: { q: string; a?: string; children?: React.ReactNode }) {
  return (
    <View className="gap-1">
      <Text className="font-sans-semibold text-[13.5px] leading-5 text-foreground">{q}</Text>
      {a ? <Answer text={a} /> : null}
      {children}
    </View>
  );
}

const remainingOf = (c: TicketCategory) => c.remaining ?? Math.max(0, c.quota - c.sold);

/** Tombol beli di akhir Info Penjualan: tamu diarahkan masuk dulu (checkout butuh akun). */
function BuyButton({ concert }: { concert: ConcertDetail }) {
  const signedIn = useSession().status === 'signed-in';
  if (concert.sales_status !== 'open' || concert.ticket_categories.length === 0) return null;
  return (
    <Button
      label={signedIn ? t('EventInfo.sales.buy') : t('EventInfo.sales.login')}
      onPress={() =>
        signedIn
          ? router.push({ pathname: '/concerts/[id]/checkout', params: { id: String(concert.id) } })
          : router.push('/login')
      }
    />
  );
}

/** Daftar harga per kategori (gaya kartu harga di denah promotor): titik warna, nama, keterangan, harga. */
function PriceList({ concert }: { concert: ConcertDetail }) {
  const tones = [colors.primary, colors.highlight, colors.info, colors.success, colors['primary-glow'], colors.warning];
  if (concert.ticket_categories.length === 0) {
    return <Text className="text-[13px] text-muted-foreground">{t('EventInfo.seatmap.empty')}</Text>;
  }
  return (
    <View className="gap-2 rounded-xl bg-stage p-4">
      <Text className="text-center font-sans-semibold text-xs uppercase tracking-widest text-background/70">
        {t('EventInfo.seatmap.priceList')}
      </Text>
      {concert.ticket_categories.map((c, i) => {
        const soldOut = c.sales_status === 'sold_out' || remainingOf(c) <= 0;
        return (
          <View key={c.id} className="flex-row items-center gap-3 rounded-lg border border-background/15 px-3 py-2.5">
            <View className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: tones[i % tones.length] }} />
            <View className="flex-1">
              <Text className="font-sans-semibold text-sm text-background">{c.name}</Text>
              {c.benefits ? (
                <Text className="text-[11px] text-background/60" numberOfLines={1}>
                  {c.benefits}
                </Text>
              ) : null}
            </View>
            <Text className={soldOut ? 'text-xs text-background/50' : 'font-sans-semibold text-sm text-background'}>
              {soldOut ? t('EventInfo.seatmap.soldOut') : formatIDR(c.price)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Satu gambar denah selebar layar, tinggi mengikuti rasio asli (denah & daftar harga promotor bervariasi). */
function SeatmapImage({ uri, label }: { uri: string; label: string }) {
  const [ratio, setRatio] = useState(4 / 3);
  return (
    <Image
      source={{ uri }}
      accessibilityLabel={label}
      contentFit="contain"
      transition={150}
      onLoad={(e) => {
        if (e.source.width && e.source.height) setRatio(e.source.width / e.source.height);
      }}
      style={{ width: '100%', aspectRatio: ratio, borderRadius: 12 }}
    />
  );
}

/** Isi satu bagian info event. */
export function EventInfoContent({ concert, section }: { concert: ConcertDetail; section: SectionId }) {
  if (section === 'sales') {
    const window = salesWindow(concert.sales_start_at, concert.sales_end_at);
    return (
      <View className="gap-5">
        <QA q={t('EventInfo.sales.whereQ', { title: concert.title })} a={t('EventInfo.sales.whereA')} />
        <QA q={t('EventInfo.sales.howManyQ')} a={t('EventInfo.sales.howManyA', { max: 4 })} />
        <QA q={t('EventInfo.sales.nameQ')} a={t('EventInfo.sales.nameA')} />
        <QA q={t('EventInfo.sales.whenQ')} a={window || t('EventInfo.sales.whenOpen')} />
        <QA q={t('EventInfo.sales.payQ')} a={t('EventInfo.sales.payA')} />
        <QA q={t('EventInfo.sales.pricesQ')}>
          <View className="gap-1 pt-1">
            {concert.ticket_categories.map((c) => {
              const period = salesWindow(c.sales_start_at, c.sales_end_at);
              return (
                <View key={c.id} className="flex-row gap-2">
                  <Text className="text-[13px] leading-5 text-foreground">•</Text>
                  <Text className="flex-1 text-[13px] leading-5 text-foreground">
                    {c.name}: {formatIDR(c.price)}
                    {period ? ` (${period})` : ''}
                  </Text>
                </View>
              );
            })}
          </View>
        </QA>
        <QA q={t('EventInfo.sales.feeQ')} a={t('Checkout.priceNote')} />
        <BuyButton concert={concert} />
      </View>
    );
  }
  if (section === 'seatmap') {
    const seat = concert.ticket_categories.find(isSeatCategory);
    const images = concert.seatmap?.images ?? [];
    return (
      <View className="gap-4">
        {concert.seatmap?.name ? <Text className="text-[13px] text-muted-foreground">{concert.seatmap.name}</Text> : null}
        {images.map((uri, i) => (
          <SeatmapImage key={`${uri}-${i}`} uri={uri} label={t('EventInfo.seatmap.imageAlt', { n: i + 1 })} />
        ))}
        <PriceList concert={concert} />
        <Text className="text-[13px] leading-5 text-muted-foreground">{t('EventInfo.seatmap.note')}</Text>
        {seat ? <SeatCategoryNotice eventId={concert.id} /> : null}
      </View>
    );
  }
  if (section === 'guide') {
    const about = htmlToText(concert.description);
    const terms = htmlToText(concert.terms_conditions) || t('ConcertDetail.defaultTerms');
    return (
      <View className="gap-5">
        {about ? <QA q={t('EventInfo.guide.aboutQ')} a={about} /> : null}
        <QA q={t('EventInfo.guide.termsQ')} a={terms} />
        {concert.organizer?.name ? <QA q={t('EventInfo.guide.organizerQ')} a={concert.organizer.name} /> : null}
      </View>
    );
  }
  if (section === 'checkin') {
    return (
      <View className="gap-5">
        <QA q={t('EventInfo.checkin.appQ')} a={t('EventInfo.checkin.appA')} />
        <QA q={t('EventInfo.checkin.howQ')} a={t('EventInfo.checkin.howA')} />
        <QA q={t('EventInfo.checkin.oneQ')} a={t('EventInfo.checkin.oneA')} />
        <QA q={t('EventInfo.checkin.batteryQ')} a={t('EventInfo.checkin.batteryA')} />
      </View>
    );
  }
  return (
    <View className="gap-5">
      <QA q={t('EventInfo.faq.transferQ')} a={t('EventInfo.faq.transferA')} />
      <QA q={t('EventInfo.faq.refundQ')} a={t('Help.faq.refund.a')} />
      <QA q={t('EventInfo.faq.accessQ')} a={t('EventInfo.faq.accessA')} />
      <QA q={t('EventInfo.faq.reentryQ')} a={t('EventInfo.faq.reentryA')} />
      <Button label={t('EventInfo.faq.help')} variant="outline" onPress={() => router.push('/help')} />
    </View>
  );
}
