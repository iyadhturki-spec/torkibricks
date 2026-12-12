// Codes and replays: the grown-ups gate, a kept build replayed with its code and scan square,
// a code loaded back (it must give the very same build), a mission code, and a mistyped code refused.
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, 'shots');
const size = (process.env.SIZE || '900x1000').split('x').map(Number);
const tag = process.env.TAG || 'share';
const MODEL = [
  { x: 0, y: 0, z: 0, w: 4, d: 2, color: 'red' },
  { x: 0, y: 0, z: 3, w: 2, d: 2, color: 'clearBlue', kind: 'window' },
  { x: 2, y: 0, z: 3, w: 2, d: 2, color: 'white', kind: 'slope', face: 3 },
  { x: 0, y: 0, z: 9, w: 2, d: 2, color: 'yellow', kind: 'tile' },
];
const MINE = [{ draft: { base: 'river', friend: 'torki', from: { x: 10, y: 6 }, home: { x: 1, y: 6 }, stars: [{ x: 2, y: 2 }], limit: 1 }, proven: true }, { draft: { base: 'islands', friend: 'torki', from: { x: 10, y: 6 }, home: { x: 1, y: 8 }, stars: [], limit: 2 }, proven: false }];
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('Content-Security') && errors.push('console: ' + m.text().slice(0, 200)));
  const vis = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  const tap = async (id) => { await vis(id).scrollIntoViewIfNeeded(); await vis(id).click(); await page.waitForTimeout(300); };
  const need = async (id, what) => { if (!(await vis(id).count())) errors.push(what); };
  const read = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem('torkibricks:' + k) || 'null'), key);

  await page.goto('http://localhost:4173/');
  await page.waitForSelector('[data-testid="map-grownups"]', { timeout: 20000 });
  await page.evaluate(([model, mine]) => { localStorage.setItem('torkibricks:shelf.v1', JSON.stringify([model])); localStorage.setItem('torkibricks:mission.mine', JSON.stringify(mine)); }, [MODEL, MINE]);
  if (process.env.APP_LANG === 'ar') await tap('map-language');
  await tap('map-grownups');
  await tap('skills-share');
  await page.waitForSelector('[data-testid="share-gate-ok"]');
  // The gate: a wrong answer does not open it.
  const box = page.locator('input:visible').first();
  await box.fill('1'); await tap('share-gate-ok');
  await need('share-gate-wrong', 'a wrong answer was not refused at the gate');
  if (await vis('share-open').count()) errors.push('the gate opened on a wrong answer');
  await page.screenshot({ path: path.join(out, `${tag}-gate.png`) });
  const sum = await page.evaluate(() => { const m = document.body.innerText.match(/(\d+)\s*×\s*(\d+)/); return Number(m[1]) * Number(m[2]); });
  await box.fill(String(sum)); await tap('share-gate-ok');
  await need('share-open', 'the right answer did not open the gate');

  // A kept build: code, scan square, and a replay that counts up to the last piece.
  await need('share-build-0-qr', 'the build has no scan square');
  const code = (await vis('share-build-0-code').innerText()).trim();
  if (!/^B[2-9A-Z-]+$/.test(code)) errors.push('the build code looks wrong: ' + code);
  await tap('share-build-0-replay');
  await page.waitForTimeout(600);
  const mid = await vis('share-build-0-step').innerText();
  await page.waitForTimeout(2600);
  const end = await vis('share-build-0-step').innerText();
  if (mid === end) errors.push('the replay did not move: ' + mid);
  await page.screenshot({ path: path.join(out, `${tag}-open.png`), fullPage: true });

  // Only the proven mission has a code.
  await need('share-mission-0-code', 'the proven mission has no code');
  if (await vis('share-mission-1-code').count()) errors.push('an unproven mission was given a code');
  const mcode = (await vis('share-mission-0-code').innerText()).trim();

  // A mistyped code is refused; the real one gives the very same build back.
  const field = page.locator('input:visible').last();
  await field.fill(code.slice(0, -1) + (code.endsWith('A') ? 'B' : 'A')); await tap('share-load');
  await need('share-loaded-bad', 'a mistyped code was not refused');
  await field.fill(code.toLowerCase()); await tap('share-load');
  await need('share-loaded-build', 'the build code did not load');
  const shelf = await read('shelf.v1');
  if (JSON.stringify(shelf[1]) !== JSON.stringify(MODEL)) errors.push('the loaded build is not the same as the one kept');
  await field.fill(mcode); await tap('share-load');
  await need('share-loaded-mission', 'the mission code did not load');
  const mine = await read('mission.mine');
  if (JSON.stringify(mine[2] && mine[2].draft) !== JSON.stringify(MINE[0].draft) || !mine[2].proven) errors.push('the loaded mission is not the same as the one kept');
  await page.screenshot({ path: path.join(out, `${tag}-loaded.png`), fullPage: true });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  if (wide) errors.push('the page is wider than the screen');
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
