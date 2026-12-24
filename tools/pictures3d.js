// Takes the pictures of the large guided models from the game's own 3D table (transparent, cropped later by the page itself).
// Run the web build on BASE first. Writes assets/images/builds/<id>.png.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs');
const path = require('path');
const base = process.env.BASE || 'http://localhost:4173';
const out = path.join(__dirname, '../assets/images/builds');
const ids = (process.env.ONLY || 'cake,dino,oasis,house,elephant,rocket,lighthouse,helicopter,ship,train,fireengine,windhouse,castle').split(',');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 700, height: 900 } });
  fs.mkdirSync(out, { recursive: true });
  for (const id of ids) {
    await page.goto(`${base}/build/${id}`);
    await page.waitForFunction(() => globalThis.__torkiPut && globalThis.__torkiScene);
    for (let n = 0; n < 200 && !(await page.locator('[data-testid="guide-done"]').count()); n++) {
      await page.evaluate(() => globalThis.__torkiPut());
      await page.waitForTimeout(15);
    }
    await page.waitForTimeout(700);
    const url = await page.evaluate(async () => {
      const s = globalThis.__torkiScene;
      // Only the model: no plate, no confetti, seen from the opening angle.
      s.scene.children.forEach((c) => { if (c.isMesh) c.visible = false; });
      s.sparks.visible = false; s.party = 0; s.batch.position.y = s.bricks.position.y = 0; s.angle = 0.6; s.tilt = 0.5;
      s.resize(900, 900); s.distance = 30;
      s.renderer.setPixelRatio(1); s.resize(900, 900);
      const img = new Image(); img.src = s.snapshot(); await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(1, 420 / Math.max(w, h));
      const o = document.createElement('canvas'); o.width = Math.round(w * k); o.height = Math.round(h * k);
      const og = o.getContext('2d'); og.imageSmoothingQuality = 'high'; og.drawImage(c, x0, y0, w, h, 0, 0, o.width, o.height);
      return o.toDataURL('image/png');
    });
    fs.writeFileSync(path.join(out, `${id}.png`), Buffer.from(url.split(',')[1], 'base64'));
    console.log(id, 'done');
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
