import { View } from 'react-native';
import Svg, { G, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { formatDate, formatTimeRange } from '@/lib/format';
import { colors } from '@/theme/tokens';
import type { ConcertDetail, TicketCategory } from '@/types/api';

// Denah kursi gaya poster promotor di LOKET X (menu Seat Map): dua kartu gelap bertumpuk.
//   1. denah 3D: panggung di atas, zona kategori bertingkat melebar ke belakang (sisi depan tebal), FOH,
//      lalu legenda harga
//   2. daftar harga: titik warna, nama, keterangan, "Rp" kecil + angka besar
// Zona mengikuti urutan kategori dari EO (pertama = paling dekat panggung). Warna satu keluarga (pink Wavy),
// makin ke belakang makin terang, seperti denah promotor yang memakai gradasi satu warna.

/** Kekuatan warna primary per zona di atas dasar putih: depan pekat, belakang lebih terang. */
const shadeOf = (index: number) => Math.max(0.35, 1 - index * 0.15);

const soldOutOf = (c: TicketCategory) =>
  c.sales_status === 'sold_out' || (c.remaining ?? Math.max(0, c.quota - c.sold)) <= 0;
const digits = (v: string | number) => Math.round(Number(v) || 0).toLocaleString('id-ID');

/** "6.4.27" (hari.bulan.tahun) seperti tanggal di poster promotor; urutan sama di kedua bahasa. */
function posterDate(iso: string) {
  const day = formatDate(iso, { day: 'numeric', month: undefined, year: undefined });
  const month = formatDate(iso, { month: 'numeric', day: undefined, year: undefined });
  const year = formatDate(iso, { year: '2-digit', day: undefined, month: undefined });
  return [day, month, year].join('.');
}

/** Titik warna zona: primary dengan kekuatan sesuai zona di atas dasar putih (sama dengan warna di denah). */
function ShadeDot({ index, size = 10 }: { index: number; size?: number }) {
  return (
    <View className="overflow-hidden rounded-full bg-background" style={{ width: size, height: size }}>
      <View className="flex-1 bg-primary" style={{ opacity: shadeOf(index) }} />
    </View>
  );
}

/** Kepala poster: judul event (huruf besar, pink) + tanggal · jam · venue. */
function PosterHeader({ concert }: { concert: ConcertDetail }) {
  return (
    <View className="items-center gap-1 px-2">
      <Text className="text-center font-display text-[19px] uppercase leading-6 text-primary" numberOfLines={2}>
        {concert.title}
      </Text>
      <Text className="text-center font-sans-semibold text-[11px] uppercase tracking-wider text-background" numberOfLines={2}>
        {[posterDate(concert.date), formatTimeRange(concert.date, concert.end_date), concert.venue].filter(Boolean).join('  ·  ')}
      </Text>
    </View>
  );
}

function PosterFooter() {
  return (
    <Text className="text-center text-[10px] text-background/50">
      {t('EventInfo.seatmap.availableAt')} <Text className="font-display text-[11px] text-background/80">{t('EventInfo.seatmap.brand')}</Text>
    </Text>
  );
}

const W = 340;
const STAGE_Y = 10;
const STAGE_H = 28;
const ZONES_Y = STAGE_Y + STAGE_H + 16;
const TOP_W = 176; // lebar zona terdepan (dekat panggung)
const BOTTOM_W = 324; // lebar tepi belakang zona terakhir
const GAP = 7;
const SIDE = 6; // tebal sisi depan tiap zona (efek 3D)

/** Denah 3D bertingkat: panggung, zona kategori, FOH. */
function TieredMap({ categories }: { categories: TicketCategory[] }) {
  // zona terdepan paling besar (area utama); zona belakang sedikit makin tinggi karena lebih dekat ke "kamera"
  const heights = categories.map((_, i) => (i === 0 ? 74 : 36 + i * 4));
  const total = heights.reduce((a, b) => a + b, 0) + GAP * Math.max(0, categories.length - 1);
  const widthAt = (y: number) => TOP_W + ((BOTTOM_W - TOP_W) * (y - ZONES_Y)) / Math.max(1, total);
  const H = ZONES_Y + total + SIDE + 8;
  // y awal tiap zona = tinggi zona sebelumnya + celah
  const starts = heights.map((_, i) => ZONES_Y + heights.slice(0, i).reduce((a, b) => a + b + GAP, 0));
  const zones = categories.map((c, i) => {
    const y0 = starts[i];
    const y1 = y0 + heights[i];
    const w0 = widthAt(y0);
    const w1 = widthAt(y1);
    const face = `${(W - w0) / 2},${y0} ${(W + w0) / 2},${y0} ${(W + w1) / 2},${y1} ${(W - w1) / 2},${y1}`;
    const side = `${(W - w1) / 2},${y1} ${(W + w1) / 2},${y1} ${(W + w1) / 2},${y1 + SIDE} ${(W - w1) / 2},${y1 + SIDE}`;
    return { c, i, y0, y1, face, side };
  });
  const stageW = TOP_W * 0.62;
  return (
    <Svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ aspectRatio: W / H }}>
      {/* panggung */}
      <Polygon
        points={`${(W - stageW) / 2},${STAGE_Y} ${(W + stageW) / 2},${STAGE_Y} ${(W + stageW) / 2 + 8},${STAGE_Y + STAGE_H} ${(W - stageW) / 2 - 8},${STAGE_Y + STAGE_H}`}
        fill={colors.input}
      />
      <Rect x={(W - stageW) / 2 - 8} y={STAGE_Y + STAGE_H} width={stageW + 16} height={4} fill={colors['muted-foreground']} />
      <SvgText
        x={W / 2}
        y={STAGE_Y + STAGE_H / 2 + 1}
        fill={colors.stage}
        fontSize={12}
        fontWeight="bold"
        letterSpacing={2}
        textAnchor="middle"
        alignmentBaseline="middle">
        {t('EventInfo.seatmap.stage')}
      </SvgText>

      {zones.map(({ c, i, y0, y1, face, side }) => {
        const shade = shadeOf(i);
        const mid = (y0 + y1) / 2;
        return (
          <G key={c.id} opacity={soldOutOf(c) ? 0.45 : 1}>
            {/* sisi depan (tebal) lebih gelap, lalu permukaan zona */}
            <Polygon points={side} fill={colors.background} />
            <Polygon points={side} fill={colors.primary} fillOpacity={shade} />
            <Polygon points={side} fill={colors.stage} fillOpacity={0.45} />
            <Polygon points={face} fill={colors.background} />
            <Polygon points={face} fill={colors.primary} fillOpacity={shade} />
            <SvgText
              x={W / 2}
              y={c.benefits ? mid - 5 : mid + 1}
              fill={colors.stage}
              fontSize={i === 0 ? 14 : 12}
              fontWeight="bold"
              textAnchor="middle"
              alignmentBaseline="middle">
              {c.name}
            </SvgText>
            {c.benefits ? (
              <SvgText x={W / 2} y={mid + 9} fill={colors.stage} fillOpacity={0.75} fontSize={8} textAnchor="middle" alignmentBaseline="middle">
                {c.benefits.length > 40 ? `${c.benefits.slice(0, 39)}…` : c.benefits}
              </SvgText>
            ) : null}
          </G>
        );
      })}

      {/* FOH (meja operator suara & lampu) di tengah belakang zona terdepan, seperti denah promotor */}
      {zones.length > 1 ? (
        <G>
          <Rect x={W / 2 - 22} y={zones[0].y1 - 20} width={44} height={14} rx={2} fill={colors.stage} />
          <SvgText
            x={W / 2}
            y={zones[0].y1 - 12.5}
            fill={colors.background}
            fontSize={8}
            fontWeight="bold"
            textAnchor="middle"
            alignmentBaseline="middle">
            {t('EventInfo.seatmap.foh')}
          </SvgText>
        </G>
      ) : null}
    </Svg>
  );
}

/** Kartu 1: denah 3D + legenda harga di bawahnya. */
function MapCard({ concert }: { concert: ConcertDetail }) {
  const cats = concert.ticket_categories;
  return (
    <View className="gap-4 overflow-hidden rounded-xl bg-stage px-4 py-5">
      <PosterHeader concert={concert} />
      <TieredMap categories={cats} />
      <View className="flex-row flex-wrap justify-center gap-x-3 gap-y-2">
        {cats.map((c, i) => (
          <View key={c.id} className="flex-row items-center gap-1.5">
            <ShadeDot index={i} />
            <View>
              <Text className="text-[9px] text-background/80">{c.name}</Text>
              <View className="rounded border border-background/30 px-1.5">
                <Text className="font-sans-bold text-[11px] text-background">
                  <Text className="text-[8px] text-background/70">Rp </Text>
                  {soldOutOf(c) ? t('EventInfo.seatmap.soldOut') : digits(c.price)}
                </Text>
              </View>
            </View>
          </View>
        ))}
      </View>
      <PosterFooter />
    </View>
  );
}

/** Kartu 2: daftar harga per kategori ala poster promotor. */
function PriceCard({ concert }: { concert: ConcertDetail }) {
  return (
    <View className="gap-4 overflow-hidden rounded-xl bg-stage px-5 py-6">
      <PosterHeader concert={concert} />
      <View className="gap-3 px-3">
        {concert.ticket_categories.map((c, i) => {
          const soldOut = soldOutOf(c);
          return (
            <View key={c.id} className="flex-row items-center gap-4" style={{ opacity: soldOut ? 0.5 : 1 }}>
              <ShadeDot index={i} size={16} />
              <View className="flex-1 items-center rounded-lg border border-background/25 px-3 py-2">
                <Text className="text-center font-sans-bold text-[14px] text-background">{c.name}</Text>
                {c.benefits ? (
                  <Text className="text-center text-[10px] text-background/60" numberOfLines={1}>
                    {c.benefits}
                  </Text>
                ) : null}
                {soldOut ? (
                  <Text className="pt-0.5 font-display text-[18px] uppercase text-background">{t('EventInfo.seatmap.soldOut')}</Text>
                ) : (
                  <Text className="pt-0.5 font-display text-[22px] leading-7 text-background">
                    <Text className="font-sans-semibold text-[11px] text-background/80">Rp </Text>
                    {digits(c.price)}
                  </Text>
                )}
              </View>
            </View>
          );
        })}
      </View>
      <PosterFooter />
    </View>
  );
}

/** Denah kursi + daftar harga buatan Wavy (dipakai bila EO belum mengunggah gambar denah sendiri). */
export function SeatmapPoster({ concert }: { concert: ConcertDetail }) {
  if (concert.ticket_categories.length === 0) {
    return <Text className="text-[13px] text-muted-foreground">{t('EventInfo.seatmap.empty')}</Text>;
  }
  return (
    <View className="gap-3">
      <MapCard concert={concert} />
      <PriceCard concert={concert} />
    </View>
  );
}
