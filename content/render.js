// Makes the videos: node content/render.js <folder> [id ...]   (every video when no id is given)
// Each one is drawn once and written twice, in English and in Arabic. The "What this build trains"
// videos also get a "for-voice" copy with the music turned down, to record a voice over.
// ONLY_SOUND=1 keeps the pictures that are already in the folder and mixes the sound again.
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { openFilm, root } = require('./serve');

const FPS = 30;
const RATE = 44100;
// The tune of each series, in set one and after it.
const TUNES = {
  challenge: ['play', 'world'],
  trains: ['story', 'map'],
  blueprint: ['mission', 'mission'],
  changed: ['rain', 'rain'],
};
const sounds = path.join(root, 'assets/sounds');
const pcm = (file, args = []) => {
  const b = execFileSync('ffmpeg', ['-v', 'error', ...args, '-i', path.join(sounds, file), '-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4);
};

function soundtrack(file, info, tune, from, loud) {
  const n = Math.ceil(info.seconds * RATE);
  const mix = new Float32Array(n);
  const music = pcm(`music-${tune}.mp3`, ['-ss', String(from), '-t', String(info.seconds)]);
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    mix[i] = (music[i] || 0) * loud * Math.min(1, t / 0.25, (info.seconds - t) / 1.2);
  }
  const fx = { click: [pcm('click.wav'), 0.9], cheer: [pcm('cheer.wav'), 0.5], pop: [pcm('unclick.wav'), 0.8] };
  for (const cue of info.cues) {
    const [wave, gain] = fx[cue.sound];
    const at = Math.round(cue.t * RATE);
    for (let i = 0; i < wave.length && at + i < n; i++) mix[at + i] += wave[i] * gain;
  }
  fs.writeFileSync(file, Buffer.from(mix.buffer));
}

(async () => {
  const [out, ...only] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const { page, close } = await openFilm();
  const sets = await page.evaluate(() => film.facts().SETS);
  for (const [series, tunes] of Object.entries(TUNES)) {
    const ids = sets.flatMap((s) => s[series]);
    for (const [k, id] of ids.entries()) {
      const tune = tunes[sets[0][series].includes(id) ? 0 : 1];
      if (only.length && !only.includes(id)) continue;
      const began = Date.now();
      const info = await page.evaluate((i) => film.open(i), id);
      const name = (l) => path.join(out, `${series}-${k + 1}-${id}-${l}`);
      const pipes = process.env.ONLY_SOUND ? [] : ['en', 'ar'].map((l) => {
        const p = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', `${name(l)}.silent.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
        p.done = new Promise((ok, no) => p.on('close', (c) => (c ? no(new Error(`ffmpeg ${c}`)) : ok())));
        return p;
      });
      if (process.env.ONLY_SOUND) for (const l of ['en', 'ar']) fs.renameSync(`${name(l)}.mp4`, `${name(l)}.silent.mp4`);
      const frames = pipes.length ? Math.round(info.seconds * FPS) : 0;
      for (let f = 0; f < frames; f++) {
        const shots = await page.evaluate((t) => film.frame(t), f / FPS);
        await Promise.all(shots.map((s, i) => new Promise((ok) => pipes[i].stdin.write(Buffer.from(s.split(',')[1], 'base64'), ok))));
      }
      pipes.forEach((p) => p.stdin.end());
      await Promise.all(pipes.map((p) => p.done));
      const cover = await page.evaluate((t) => film.frame(t, 0.92), info.cover);
      const mixes = [['', 1.25], ...(series === 'trains' ? [['-for-voice', 0.3]] : [])];
      for (const [tail, loud] of mixes) {
        const wav = `${name('mix')}${tail}.f32`;
        soundtrack(wav, info, tune, 4 + (k % 4) * 26, loud);
        for (const l of ['en', 'ar']) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${name(l)}.silent.mp4`, '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', wav, '-map', '0:v', '-map', '1:a', '-af', 'alimiter=limit=0.84:level=false', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', `${name(l)}${tail}.mp4`]);
        fs.unlinkSync(wav);
      }
      ['en', 'ar'].forEach((l, i) => {
        fs.unlinkSync(`${name(l)}.silent.mp4`);
        fs.writeFileSync(`${name(l)}-cover.jpg`, Buffer.from(cover[i].split(',')[1], 'base64'));
      });
      console.log(id, info.seconds.toFixed(1), 's of video in', Math.round((Date.now() - began) / 1000), 's');
    }
  }
  await close();
})();
