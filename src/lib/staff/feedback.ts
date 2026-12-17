// Umpan balik hasil scan di gate: getar (expo-haptics) + bunyi (expo-audio), PLAN-v3 §6.
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

type Kind = 'valid' | 'used' | 'invalid';

const SOURCES: Record<Kind, number> = {
  valid: require('../../../assets/sounds/valid.wav'),
  used: require('../../../assets/sounds/used.wav'),
  invalid: require('../../../assets/sounds/invalid.wav'),
};

let players: Partial<Record<Kind, AudioPlayer>> = {};
let ready = false;

/** Siapkan pemutar suara lebih awal (saat layar scan dibuka) supaya scan pertama langsung berbunyi. */
export async function prepareFeedback() {
  if (ready) return;
  ready = true;
  try {
    // tetap berbunyi walau HP dalam mode senyap (iOS)
    await setAudioModeAsync({ playsInSilentMode: true });
  } catch {
    // mode audio tidak tersedia (web): abaikan
  }
  players = {
    valid: createAudioPlayer(SOURCES.valid),
    used: createAudioPlayer(SOURCES.used),
    invalid: createAudioPlayer(SOURCES.invalid),
  };
}

export async function scanFeedback(kind: Kind) {
  const haptic =
    kind === 'valid'
      ? Haptics.NotificationFeedbackType.Success
      : kind === 'used'
        ? Haptics.NotificationFeedbackType.Warning
        : Haptics.NotificationFeedbackType.Error;
  Haptics.notificationAsync(haptic).catch(() => {});
  try {
    await prepareFeedback();
    const p = players[kind];
    if (!p) return;
    await p.seekTo(0);
    p.play();
  } catch {
    // tanpa suara tetap ada getar & tampilan besar
  }
}

export function releaseFeedback() {
  Object.values(players).forEach((p) => p?.remove());
  players = {};
  ready = false;
}
