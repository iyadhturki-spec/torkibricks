// Renders the game's sounds to WAV files for the phone and tablet app. The recipes are the same
// as in src/game/sound.ts (which makes them live in the browser), so both versions sound alike.
// Run: node tools/render-sounds.js
const fs = require('fs');
const path = require('path');
const RATE = 22050;
const out = path.join(__dirname, '..', 'assets', 'sounds');

const wave = { sine: (p) => Math.sin(p), triangle: (p) => (2 / Math.PI) * Math.asin(Math.sin(p)), square: (p) => (Math.sin(p) >= 0 ? 1 : -1) * 0.6 };

function tone(buf, at, from, to, length, gain, type = 'sine', wrap = false) {
  const n = Math.floor(length * RATE);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const f = from * Math.pow(to / from, k);
    phase += (2 * Math.PI * f) / RATE;
    const g = gain * Math.pow(0.0001 / gain, k);
    let j = Math.floor(at * RATE) + i;
    if (wrap) j %= buf.length;
    if (j < buf.length) buf[j] += wave[type](phase) * g;
  }
}

function noise(buf, at, length, band, gain) {
  const n = Math.floor(length * RATE);
  // Band-pass biquad, Q 1.4.
  const w = (2 * Math.PI * band) / RATE;
  const alpha = Math.sin(w) / (2 * 1.4);
  const b0 = alpha, b2 = -alpha, a0 = 1 + alpha, a1 = -2 * Math.cos(w), a2 = 1 - alpha;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  let seed = 12345 + Math.floor(band);
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  for (let i = 0; i < n; i++) {
    const x = rand() * (1 - i / n) ** 2;
    const y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    const j = Math.floor(at * RATE) + i;
    if (j < buf.length) buf[j] += y * gain * 3;
  }
}

/** A music note: quick rise, long fall. */
function note(buf, at, freq, length, gain, type) {
  const n = Math.floor(length * RATE);
  const rise = Math.floor(0.03 * RATE);
  for (let i = 0; i < n; i++) {
    const g = i < rise ? (gain * i) / rise : gain * Math.pow(0.0001 / gain, (i - rise) / (n - rise));
    buf[(Math.floor(at * RATE) + i) % buf.length] += wave[type]((2 * Math.PI * freq * i) / RATE) * g;
  }
}

function save(name, seconds, make, level = 0.9) {
  const buf = new Float32Array(Math.ceil(seconds * RATE));
  make(buf);
  let peak = 0;
  for (const v of buf) peak = Math.max(peak, Math.abs(v));
  const scale = peak > 0 ? level / peak : 1;
  const data = Buffer.alloc(44 + buf.length * 2);
  data.write('RIFF', 0); data.writeUInt32LE(36 + buf.length * 2, 4); data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(RATE, 24); data.writeUInt32LE(RATE * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
  data.write('data', 36); data.writeUInt32LE(buf.length * 2, 40);
  for (let i = 0; i < buf.length; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, buf[i] * scale)) * 32767), 44 + i * 2);
  fs.writeFileSync(path.join(out, `${name}.wav`), data);
  console.log(name, `${(data.length / 1024).toFixed(0)} KB`);
}

fs.mkdirSync(out, { recursive: true });
save('click', 0.12, (b) => { noise(b, 0, 0.018, 4200, 0.9); tone(b, 0, 2300, 1500, 0.025, 0.25, 'square'); noise(b, 0.022, 0.05, 1100, 0.7); tone(b, 0.022, 520, 300, 0.07, 0.35); });
save('unclick', 0.08, (b) => { noise(b, 0, 0.03, 1800, 0.5); tone(b, 0, 380, 620, 0.05, 0.2); }, 0.6);
save('nope', 0.16, (b) => tone(b, 0, 220, 160, 0.12, 0.2, 'triangle'), 0.5);
save('cheer', 0.55, (b) => [523, 659, 784, 1047].forEach((f, i) => tone(b, i * 0.09, f, f, 0.22, 0.22, 'triangle')), 0.7);
save('siren', 0.7, (b) => [660, 880, 660, 880].forEach((f, i) => tone(b, i * 0.16, f, f, 0.15, 0.16, 'triangle')), 0.6);
save('splash', 0.4, (b) => { noise(b, 0, 0.35, 2600, 0.5); tone(b, 0.05, 900, 300, 0.3, 0.12); }, 0.6);
save('thud', 0.4, (b) => { tone(b, 0, 140, 55, 0.35, 0.4); noise(b, 0, 0.12, 500, 0.6); }, 0.8);

// The whole song of every tune, from the very same recipe the browser plays: notesAt in
// src/game/tunes.ts is read here as it is written, so the two can never drift apart.
// Songs are long, so they are kept as small AAC files (.m4a) instead of WAV.
const ts = require('typescript');
const { execFileSync } = require('child_process');
const TUNES = require('../src/game/tunes.json');
const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', 'src', 'game', 'tunes.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText;
const tunes = { exports: {} };
new Function('module', 'exports', 'require', code)(tunes, tunes.exports, (name) => (name === './tunes.json' ? TUNES : require(name)));
const { notesAt, songSteps } = tunes.exports;
for (const [name, tune] of Object.entries(TUNES)) {
  const steps = songSteps(tune);
  save(`music-${name}`, steps * tune.beat, (b) => {
    for (let s = 0; s < steps; s++) for (const n of notesAt(tune, s)) note(b, s * tune.beat, n.freq, n.length, n.gain, n.voice);
  }, 0.8);
  const wav = path.join(out, `music-${name}.wav`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-c:a', 'aac', '-b:a', '64k', path.join(out, `music-${name}.m4a`)]);
  fs.unlinkSync(wav);
  console.log(`music-${name}.m4a`, `${(fs.statSync(path.join(out, `music-${name}.m4a`)).size / 1024).toFixed(0)} KB`, `${Math.round(steps * tune.beat)} s`);
}
