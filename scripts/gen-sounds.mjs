// Buat bunyi umpan balik scan (assets/sounds/*.wav) — nada sintetis, tanpa file pihak ketiga.
//   node scripts/gen-sounds.mjs
// valid: dua nada naik (cerah) · used: dua nada sama (peringatan) · invalid: nada rendah panjang (ditolak)
import fs from 'node:fs';
import path from 'node:path';

const RATE = 22050;
const out = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..', 'assets', 'sounds');
fs.mkdirSync(out, { recursive: true });

function tone(freq, ms, volume = 0.5) {
  const n = Math.round((RATE * ms) / 1000);
  return Array.from({ length: n }, (_, i) => {
    const env = Math.min(1, i / (RATE * 0.005), (n - i) / (RATE * 0.02)); // attack 5ms, release 20ms
    return Math.sin((2 * Math.PI * freq * i) / RATE) * volume * env;
  });
}
const silence = (ms) => new Array(Math.round((RATE * ms) / 1000)).fill(0);

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767, i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

const sounds = {
  valid: [...tone(880, 90), ...silence(30), ...tone(1320, 140)],
  used: [...tone(660, 120), ...silence(80), ...tone(660, 120)],
  invalid: [...tone(220, 420, 0.6)],
};
for (const [name, samples] of Object.entries(sounds)) fs.writeFileSync(path.join(out, `${name}.wav`), wav(samples));
console.log('ditulis:', Object.keys(sounds).map((n) => `assets/sounds/${n}.wav`).join(', '));
