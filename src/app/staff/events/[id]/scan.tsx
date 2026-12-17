import * as Crypto from 'expo-crypto';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AlertTriangle, Camera, CheckCircle2, Keyboard, X, XCircle } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { t } from '@/i18n';
import { cn } from '@/lib/cn';
import { formatTime } from '@/lib/format';
import { findTicket, getManifest, recordScan, type ManifestMeta } from '@/lib/staff/db';
import { decideScan, type ScanDecision } from '@/lib/staff/decide';
import { prepareFeedback, scanFeedback } from '@/lib/staff/feedback';
import { colors } from '@/theme/tokens';

const RESULT_MS = 2600;
const SAME_CODE_MS = 3000;

/**
 * Scan di gate (PLAN-v3 §6–7): selalu diputuskan dari data di HP (tanda tangan Ed25519 + manifest),
 * online maupun offline. VALID = tiket ditandai terpakai + masuk antrean sinkron.
 * Hasil tampil besar: VALID (hijau) / SUDAH DIPAKAI (kuning) / TIDAK VALID (merah) + getar + bunyi.
 */
export default function StaffScanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const eventId = Number(id);
  const [permission, requestPermission] = useCameraPermissions();
  const [manifest, setManifest] = useState<ManifestMeta | null | undefined>(undefined);
  const [mode, setMode] = useState<'camera' | 'code'>('camera');
  const [code, setCode] = useState('');
  const [result, setResult] = useState<ScanDecision | null>(null);
  const busy = useRef(false);
  const last = useRef<{ text: string; at: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    getManifest(eventId).then(setManifest, () => setManifest(null));
    prepareFeedback().catch(() => {});
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [eventId]);

  const handle = useCallback(
    async (text: string, kind: 'qr' | 'code') => {
      if (!manifest || busy.current) return;
      const now = Date.now();
      if (kind === 'qr' && last.current && last.current.text === text && now - last.current.at < SAME_CODE_MS) return;
      last.current = { text, at: now };
      busy.current = true;
      // lookup SQLite async -> ambil dulu tiketnya, lalu putuskan secara sinkron
      const decisionProbe = decideScan({ text, kind, eventId, keys: manifest.keys, endsAt: manifest.ends_at, now, lookup: () => null });
      const ticket = decisionProbe.code ? await findTicket(eventId, decisionProbe.code) : null;
      const decision = decideScan({ text, kind, eventId, keys: manifest.keys, endsAt: manifest.ends_at, now, lookup: () => ticket });
      // waktu scan dikoreksi dengan selisih jam server (PLAN-v3 §7.1)
      const scannedAt = new Date(now + manifest.offset_ms).toISOString();
      await recordScan({
        client_scan_id: Crypto.randomUUID(),
        event_id: eventId,
        ticket_code: decision.code,
        scanned_at: scannedAt,
        local_result: decision.result,
        local_reason: decision.result === 'invalid' ? decision.reason : null,
      }).catch(() => {});
      setResult(decision);
      void scanFeedback(decision.result);
      timer.current = setTimeout(() => {
        setResult(null);
        busy.current = false;
      }, RESULT_MS);
    },
    [eventId, manifest]
  );

  function next() {
    if (timer.current) clearTimeout(timer.current);
    setResult(null);
    busy.current = false;
  }

  function onBarcode(e: BarcodeScanningResult) {
    void handle(e.data, 'qr');
  }

  function onCode() {
    if (!code.trim()) return;
    void handle(code, 'code');
    setCode('');
  }

  const close = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('Staff.scan.close')}
      onPress={() => router.back()}
      className="h-11 w-11 items-center justify-center rounded-full bg-overlay-scrim">
      <X color={colors['primary-foreground']} size={22} />
    </Pressable>
  );

  return (
    <View className="flex-1 bg-stage">
      <StatusBar style="light" />
      {mode === 'camera' && permission?.granted && manifest ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={result ? undefined : onBarcode}
        />
      ) : null}

      <SafeAreaView edges={['top', 'bottom']} className="flex-1 justify-between">
        <View className="flex-row items-center justify-between gap-3 px-4 pt-2">
          {close}
          <View className="flex-row rounded-full bg-overlay-scrim p-1">
            {(['camera', 'code'] as const).map((m) => (
              <Pressable
                key={m}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === m }}
                onPress={() => setMode(m)}
                className={cn('flex-row items-center gap-1.5 rounded-full px-3 py-1.5', mode === m && 'bg-primary-foreground')}>
                {m === 'camera' ? (
                  <Camera color={mode === m ? colors.foreground : colors['primary-foreground']} size={16} />
                ) : (
                  <Keyboard color={mode === m ? colors.foreground : colors['primary-foreground']} size={16} />
                )}
                <Text className={cn('text-xs font-sans-semibold', mode === m ? 'text-foreground' : 'text-primary-foreground')}>
                  {t(m === 'camera' ? 'Staff.scan.camera' : 'Staff.scan.code')}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {manifest === null ? (
          <Center>
            <Text className="text-center text-primary-foreground">{t('Staff.scan.noData')}</Text>
          </Center>
        ) : mode === 'camera' && !permission?.granted ? (
          <Center>
            <Camera color={colors['primary-foreground']} size={40} />
            <Text className="text-center text-primary-foreground">
              {permission?.canAskAgain === false ? t('Staff.scan.permissionBlocked') : t('Staff.scan.permission')}
            </Text>
            {permission?.canAskAgain !== false ? <Button label={t('Staff.scan.allow')} onPress={requestPermission} /> : null}
          </Center>
        ) : mode === 'camera' ? (
          <View className="items-center">
            <View className="h-64 w-64 rounded-3xl border-4 border-primary-foreground/80" />
            <Text className="mt-4 text-center text-sm text-primary-foreground">{t('Staff.scan.aim')}</Text>
          </View>
        ) : (
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="gap-3 px-4">
            <View className="gap-3 rounded-2xl bg-background p-4">
              <Input
                label={t('Staff.scan.codeLabel')}
                value={code}
                onChangeText={setCode}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={20}
                placeholder={t('Staff.scan.codePlaceholder')}
                returnKeyType="done"
                onSubmitEditing={onCode}
                className="font-mono"
              />
              <Button label={t('Staff.scan.check')} onPress={onCode} disabled={!code.trim() || !!result} size="lg" />
            </View>
          </KeyboardAvoidingView>
        )}

        <View className="px-4 pb-2">{result ? <ResultPanel result={result} onNext={next} /> : <View className="h-4" />}</View>
      </SafeAreaView>
    </View>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <View className="items-center gap-4 px-8">{children}</View>;
}

const REASON_KEYS = ['format', 'signature', 'unknown_key', 'wrong_event', 'not_in_manifest', 'event_ended'] as const;

function ResultPanel({ result, onNext }: { result: ScanDecision; onNext: () => void }) {
  const style =
    result.result === 'valid'
      ? { box: 'bg-success', Icon: CheckCircle2, label: t('Staff.scan.valid') }
      : result.result === 'used'
        ? { box: 'bg-warning', Icon: AlertTriangle, label: t('Staff.scan.used') }
        : { box: 'bg-destructive', Icon: XCircle, label: t('Staff.scan.invalid') };
  return (
    <Pressable
      accessibilityRole="alert"
      accessibilityLabel={style.label}
      onPress={onNext}
      className={cn('items-center gap-2 rounded-3xl px-6 py-8', style.box)}>
      <style.Icon color={colors['primary-foreground']} size={64} />
      <Text variant="display" className="text-center text-4xl text-primary-foreground">
        {style.label}
      </Text>
      {result.result === 'valid' ? (
        <>
          <Text className="text-center text-xl font-sans-semibold text-primary-foreground">{result.ticket.owner_name}</Text>
          <Text variant="mono" className="text-center text-sm text-primary-foreground/90">
            {result.ticket.category} · {result.code}
          </Text>
        </>
      ) : result.result === 'used' ? (
        <>
          <Text className="text-center text-base text-primary-foreground">{result.ticket.owner_name}</Text>
          <Text variant="mono" className="text-center text-sm text-primary-foreground/90">
            {result.ticket.scanned_at ? t('Staff.scan.usedAt', { time: formatTime(result.ticket.scanned_at) }) : result.code}
          </Text>
        </>
      ) : (
        <Text className="text-center text-base text-primary-foreground">
          {t(`Staff.scan.reason.${REASON_KEYS.includes(result.reason) ? result.reason : 'format'}`)}
        </Text>
      )}
      <Text className="mt-2 text-xs text-primary-foreground/80">{t('Staff.scan.tapNext')}</Text>
    </Pressable>
  );
}
