// Puts the review page together: node content/review.js <rendered folder> <channel folder> <cards folder> <out>
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const esbuild = require(process.env.ESBUILD ? path.join(process.env.ESBUILD, 'node_modules/esbuild') : 'esbuild');
const [films, channel, cards, out] = process.argv.slice(2);
fs.mkdirSync(path.join(out, 'v'), { recursive: true });
const js = esbuild.buildSync({ entryPoints: [path.join(__dirname, 'posts.ts')], bundle: true, write: false, format: 'cjs' }).outputFiles[0].text;
const m = { exports: {} };
new Function('module', 'exports', js)(m, m.exports);
const count = {};
const posts = m.exports.POSTS.map((p) => ({ ...p, file: `${p.series}-${(count[p.series] = (count[p.series] || 0) + 1)}-${p.id}` }));
fs.writeFileSync(path.join(out, 'index.html'), fs.readFileSync(path.join(__dirname, 'review.html'), 'utf8').replace('/*POSTS*/[]', () => JSON.stringify(posts).replace(/</g, '\\u003c')));
const jpg = (from, to, size) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', from, '-vf', `scale=${size}`, '-q:v', '3', path.join(out, to)]);
for (const p of posts) for (const l of ['en', 'ar']) {
  const f = path.join(films, `${p.file}-${l}`);
  if (!fs.existsSync(`${f}.mp4`)) { console.log('missing', p.file, l); continue; }
  fs.copyFileSync(`${f}.mp4`, path.join(out, 'v', `${p.file}-${l}.mp4`));
  jpg(`${f}-cover.jpg`, `v/${p.file}-${l}-cover.jpg`, '540:-1');
}
jpg(path.join(channel, 'banner-2560x1440.png'), 'banner.jpg', '1600:-1,crop=1600:480');
jpg(path.join(channel, 'profile-picture.png'), 'profile.jpg', '400:-1');
for (const s of ['challenge', 'trains', 'blueprint', 'changed']) for (const l of ['en', 'ar']) jpg(path.join(channel, `playlist-${s}-${l}.png`), `playlist-${s}-${l}.jpg`, '800:-1');
// Four pages from the cards of each set.
for (const [tail, pages, mark] of [['', [3, 4, 9, 17], ''], ['set-2-', [3, 4, 13, 18], '2-']]) for (const l of ['en', 'ar']) pages.forEach((n, i) => {
  execFileSync('pdftoppm', ['-r', '75', '-f', String(n), '-l', String(n), '-singlefile', '-jpeg', path.join(cards, `build-cards-${tail}${l}.pdf`), path.join(out, `card-${mark}${l}-${i + 1}`)]);
});
fs.copyFileSync(path.join(__dirname, '../assets/mascot/turki.png'), path.join(out, 'torki.png'));
