// Checks the creative corner: the worlds hub, every quest won with a known build, and a world where friends walk about.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
const lang = process.env.APP_LANG || 'en';
const size = (process.env.SIZE || '900x1000').split('x').map(Number);
let n = 0;
const b = (x, y, z, w, d, color = 'red') => ({ id: `t${n++}`, x, y, z: z * 3, w, d, color });
const C = ['red', 'blue', 'yellow', 'green', 'orange', 'purple'];
const ANSWERS = {
  tower: [0, 1, 2, 3, 4, 5].map((z) => b(5, 5, z, 2, 2)),
  rainbow: C.map((c, z) => b(5, 5, z, 2, 2, c)),
  wall: [0, 1, 2].flatMap((z) => [b(2, 5, z, 4, 1, 'white'), b(6, 5, z, 4, 1, 'white')]),
  pyramid: [b(2, 2, 0, 2, 6, 'yellow'), b(4, 2, 0, 2, 6, 'yellow'), b(6, 2, 0, 2, 6, 'yellow'), b(3, 3, 1, 2, 4, 'orange'), b(5, 3, 1, 2, 4, 'orange'), b(4, 4, 2, 2, 2, 'yellow'), b(4, 4, 3, 1, 1, 'orange')],
  stairs: [b(6, 5, 0, 1, 2), b(5, 5, 0, 1, 2), b(5, 5, 1, 1, 2), b(4, 5, 0, 1, 2), b(4, 5, 1, 1, 2), b(4, 5, 2, 1, 2), b(3, 5, 0, 1, 2), b(3, 5, 1, 1, 2), b(3, 5, 2, 1, 2), b(3, 5, 3, 1, 2)],
  roof: [b(4, 6, 0, 1, 1), b(4, 6, 1, 1, 1), b(8, 6, 0, 1, 1), b(8, 6, 1, 1, 1), b(4, 6, 2, 5, 1, 'blue')],
  pen: [0, 1].flatMap((z) => [b(4, 4, z, 5, 1, 'brown'), b(4, 8, z, 5, 1, 'brown'), b(4, 5, z, 1, 3, 'brown'), b(8, 5, z, 1, 3, 'brown')]),
  bridge: [b(2, 5, 1, 2, 2), b(8, 5, 1, 2, 2), b(3, 5, 2, 6, 2, 'yellow')],
  mirror: [b(0, 0, 0, 6, 2, 'blue'), b(6, 0, 0, 6, 2, 'blue'), b(4, 4, 0, 2, 2, 'red'), b(6, 4, 0, 2, 2, 'red')],
  road: [0, 4].map((x) => ({ ...b(x + 2, 5, 0, 4, 1, 'grey'), kind: 'tile' })),
  house: [{ ...b(4, 4, 0, 3, 1), kind: 'door' }, { ...b(7, 4, 0, 2, 1), kind: 'window' }, ...[4, 5, 6, 7].map((x) => ({ ...b(x, 4, 3, 1, 1), kind: 'slope' }))],
  castle: Array.from({ length: 30 }, (_, i) => b((i % 6) * 2, (Math.floor(i / 6) % 2) * 2, Math.floor(i / 12), 2, 2, C[i % 4])).concat([b(0, 8, 3, 2, 2), b(0, 8, 4, 2, 2)]),
};
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const vis = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  const shot = async (name) => {
    await page.screenshot({ path: path.join(out, `world-${lang}-${name}.png`) });
    const wide = await page.evaluate(() => Math.max(...[...document.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right)) - innerWidth);
    if (wide > 2) errors.push(`${name}: content is ${Math.round(wide)}px wider than the screen`);
  };
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-free"]', { timeout: 20000 });
  if (lang === 'ar') await vis('map-language').click();
  await vis('map-free').click();
  await page.waitForSelector('[data-testid="quest-tower"]:visible'); await page.waitForTimeout(400); await shot('hub');
  for (const [id, bricks] of Object.entries(ANSWERS)) {
    await vis(`quest-${id}`).click();
    await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(1200);
    if (id === 'bridge' || id === 'stairs' || id === 'pen') await shot(`${id}-start`);
    // Show the answer on the table too, so the pictures are worth looking at.
    await page.evaluate((list) => { globalThis.__torkiScene.setBricks(list); globalThis.__torkiBuild(list); }, bricks);
    await page.waitForSelector('[data-testid="quest-done"]:visible', { timeout: 8000 });
    await page.waitForTimeout(500); await shot(`${id}-won`);
    await vis('quest-close').click();
    await page.waitForSelector('[data-testid="quest-tower"]:visible');
    console.log(id, 'won');
  }
  const friends = await vis('world-friends').innerText();
  if (!friends.includes('13') && !friends.includes('١٣')) errors.push('expected 13 friends after all quests: ' + friends);
  await shot('hub-after');
  for (const land of ['meadow', 'lake', 'hills', 'snow']) {
    await vis(`world-${land}`).click();
    await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(3500); await shot(`land-${land}`);
    await vis('header-back').click(); await page.waitForSelector('[data-testid="quest-tower"]:visible');
  }
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
