// Takes the store pictures from the real app and frames them: docs/store/pictures/<phone|tablet>-<en|ar>-<n>.png and banner-<en|ar>.png.
// Run with the web export served on 4173: node tools/storepics.js   (ONLY=phone-en,banner to take some)
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');
const ts = require('typescript');

const root = path.join(__dirname, '..');
require.extensions['.ts'] = (m, file) => m._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, file);
const find = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) { return find.call(this, request.startsWith('@/') ? path.join(root, 'src', request.slice(2)) : request, ...rest); };
const { getGuided, piecesIn } = require('../src/game/bigbuilds.ts');
const { startGround } = require('../src/game/ground.ts');

const out = path.join(root, 'docs/store/pictures');
const raw = fs.mkdtempSync(path.join(os.tmpdir(), 'store-'));
const base = process.env.BASE || 'http://localhost:4173';
const only = process.env.ONLY?.split(',');

/** A town made of the game's own models, each moved to its plot. */
const town = [['house', 7, 10], ['lighthouse', 14, 8], ['fireengine', 0, 13], ['castle', 21, 0], ['windhouse', -2, 21], ['helicopter', 22, 20], ['oasis', 0, -1], ['train', 10, 24]].flatMap(([id, dx, dy]) =>
  piecesIn(getGuided(id)).map((b) => ({ ...b, id: `${id}-${b.id}`, x: b.x + dx, y: b.y + dy })));
const inside = town.filter((b) => b.x >= 0 && b.y >= 0 && b.x + b.w <= 32 && b.y + b.d <= 32);
if (inside.length !== town.length) throw new Error('a model stands off the table');

const stars = {};
for (const id of ['cake', 'dino', 'oasis', 'house', 'elephant']) stars[`build-${id}`] = 3;
for (let i = 1; i <= 8; i++) stars[`space-${i}`] = 3;
for (let i = 1; i <= 5; i++) stars[`ocean-${i}`] = 3;
for (const id of ['river', 'cliff', 'fire', 'truck', 'mission-duckling', 'pic-steps', 'pic-house', 'shop-bp-step']) stars[id] = 3;

const SHOTS = [
  { route: '/build/castle', pieces: 40, en: 'Build big models, one piece at a time', ar: 'ابنِ نماذج كبيرة، قطعة بعد قطعة', back: '#4F9BE8' },
  { route: '/world/town', town: true, en: 'Make your own worlds', ar: 'اصنع عوالمك أنت', back: '#2B8F66' },
  { route: '/mission/duckling', bridge: [{ id: 'a', x: 5, y: 6, z: 0, w: 2, d: 2, color: 'red' }], en: 'Build the way home', ar: 'ابنِ الطريق إلى البيت', back: '#6654B8' },
  { route: '/island/space', en: '72 short thinking games', ar: '72 لعبة تفكير قصيرة', back: '#D9573F' },
  { route: '/picture/steps', keys: [[0, 0], [2, 0], [4, 0], [6, 0]], en: 'Bricks fall. Make the picture!', ar: 'المكعبات تنزل. أكمل الصورة!', back: '#C98A12' },
  { route: '/', en: 'No ads. No internet needed.', ar: 'بلا إعلانات وبلا إنترنت', back: '#2F74BE' },
];
const FORMS = {
  phone: { view: { width: 390, height: 780 }, scale: 2.4, page: [1080, 1920], shown: 820, mobile: true },
  tablet: { view: { width: 1180, height: 740 }, scale: 1.5, page: [1920, 1080], shown: 1330, mobile: false },
};

const font = (name, file) => `@font-face{font-family:${name};font-weight:800;src:url(data:font/ttf;base64,${fs.readFileSync(file).toString('base64')})}`;
const fonts = font('Latin', path.join(root, 'node_modules/@expo-google-fonts/baloo-2/800ExtraBold/Baloo2_800ExtraBold.ttf')) + font('Arabic', path.join(root, 'node_modules/@expo-google-fonts/baloo-bhaijaan-2/800ExtraBold/BalooBhaijaan2_800ExtraBold.ttf'));
const data = (file) => `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`;
const dots = 'background-image:radial-gradient(circle,rgba(255,255,255,.13) 26%,transparent 27%);background-size:72px 72px';

const frame = (form, lang, shot, file) => {
  const [w, h] = form.page;
  const text = form.mobile ? `padding:0 70px;height:${h - form.shown * 2 - 20}px;font-size:${lang === 'ar' ? 82 : 84}px` : 'height:200px;font-size:78px';
  return `<style>${fonts}*{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;overflow:hidden;background-color:${shot.back};${dots};display:flex;flex-direction:column;align-items:center}
h1{font-family:${lang === 'ar' ? 'Arabic' : 'Latin'};font-weight:800;color:#fff;line-height:1.12;text-align:center;display:flex;align-items:center;justify-content:center;${text}}
img{width:${form.shown}px;border-radius:44px;border:14px solid #fff;box-shadow:0 14px 0 rgba(20,16,42,.28);display:block}</style><body dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><h1>${shot[lang]}</h1><img src="${data(file)}"></body>`;
};

const banner = (lang, table) => `<style>${fonts}*{box-sizing:border-box;margin:0}body{width:1024px;height:500px;overflow:hidden;background-color:#2B8F66;${dots};position:relative}
.t{position:absolute;inset-inline-start:56px;top:0;height:500px;width:470px;display:flex;flex-direction:column;justify-content:center;font-family:${lang === 'ar' ? 'Arabic' : 'Latin'};font-weight:800;color:#fff}
h1{font-size:${lang === 'ar' ? 82 : 80}px;line-height:1.1}p{font-size:36px;line-height:1.3;margin-top:10px}
.p{position:absolute;inset-inline-end:44px;top:56px;width:470px;height:380px;border-radius:44px;border:12px solid #fff;box-shadow:0 12px 0 rgba(20,16,42,.28);background:url(${data(table)}) 66% 25%/150%}
.k{position:absolute;inset-inline-end:430px;bottom:0;height:250px}</style><body dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><div class="p"></div><img class="k" src="${data(path.join(root, 'assets/mascot/poses/point.png'))}"><div class="t"><h1>${lang === 'ar' ? 'تُركي بريكس' : 'TorkiBricks'}</h1><p>${lang === 'ar' ? 'ابنِ. فكّر. ساعد أصدقاءك.' : 'Build. Think. Help your friends.'}</p></div></body>`;

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  const compose = async (html, w, h, file) => {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file });
    await page.close();
  };
  const take = async (name, lang, shot, number) => {
    const form = FORMS[name];
    const context = await browser.newContext({ viewport: form.view, deviceScaleFactor: form.scale, hasTouch: form.mobile, isMobile: form.mobile, locale: lang === 'ar' ? 'ar-SA' : 'en-US' });
    await context.addInitScript(([s, t, g]) => {
      localStorage.setItem('torkibricks:game.v1', JSON.stringify({ stars: s, bestMs: {}, lastDay: '', streak: 0, quiet: true, music: false }));
      localStorage.setItem('torkibricks:world.v3.town', JSON.stringify(t));
      localStorage.setItem('torkibricks:world.v3.town.ground', JSON.stringify(g));
    }, [stars, inside, startGround('town')]);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`${shot.route}: ${e.message}`));
    await page.goto(base + shot.route);
    await page.waitForTimeout(3500);
    for (let i = 0; i < (shot.pieces ?? 0); i++) { await page.evaluate(() => globalThis.__torkiPut()); await page.waitForTimeout(60); }
    if (shot.bridge) await page.evaluate((b) => { globalThis.__torkiScene.setBricks(b); globalThis.__torkiBuild(b); }, shot.bridge);
    for (const [x] of shot.keys ?? []) {
      for (let i = 0; i < Math.abs(x - 3); i++) { await page.keyboard.press(x < 3 ? 'ArrowLeft' : 'ArrowRight'); await page.waitForTimeout(40); }
      await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150);
    }
    await page.waitForTimeout(1800);
    const file = path.join(raw, `${name}-${lang}-${number}.png`);
    await page.screenshot({ path: file });
    if (name === 'phone' && shot.town) await page.locator('[data-testid="b3d-canvas"]').screenshot({ path: path.join(raw, `table-${lang}.png`) });
    await context.close();
    await compose(frame(form, lang, shot, file), ...form.page, path.join(out, `${name}-${lang}-${number}.png`));
  };
  const jobs = [];
  for (const name of Object.keys(FORMS)) for (const lang of ['en', 'ar']) if (!only || only.includes(`${name}-${lang}`)) SHOTS.forEach((shot, i) => jobs.push(() => take(name, lang, shot, i + 1)));
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()(); }));
  for (const lang of ['en', 'ar']) {
    const table = path.join(raw, `table-${lang}.png`);
    if (fs.existsSync(table)) await compose(banner(lang, table), 1024, 500, path.join(out, `banner-${lang}.png`));
  }
  await browser.close();
  console.log(errors.length ? errors.join('\n') : 'no errors');
})().catch((e) => { console.error(e); process.exit(1); });
