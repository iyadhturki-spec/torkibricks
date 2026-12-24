// Presses the hear buttons in the browser and checks that the recorded voice plays, not the device's own.
// node tools/voice.js (needs the web export served on 4173)
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  let bad = 0;
  const check = (ok, what) => { console.log(ok ? 'ok  ' : 'BAD ', what); if (!ok) bad++; };
  await Promise.all(['en', 'ar'].map(async (lang) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: lang === 'ar' ? 'ar-SA' : 'en-US' });
    await context.addInitScript(() => {
      window.__played = []; window.__device = 0;
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { window.__played.push(this); return play.call(this); };
      if (window.speechSynthesis) window.speechSynthesis.speak = () => { window.__device++; };
    });
    const last = (page) => page.evaluate(() => {
      const a = window.__played.filter((x) => !/music/.test(x.src)).pop();
      return a ? { src: a.src, d: a.duration, t: a.currentTime, paused: a.paused, music: window.__played.filter((x) => /music/.test(x.src)).map((x) => x.volume), device: window.__device } : { device: window.__device };
    });
    for (const [route, button] of [['/', 'welcome-hear'], ['/mission/duckling', 'hear-goal'], ['/story/river', 'hear-goal'], ['/workshop/bp-step', 'hear-goal'], ['/world/town', 'world-idea']]) {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto('http://localhost:4173' + route);
      const b = page.getByTestId(button).first();
      try {
        await b.waitFor({ timeout: 15000 });
        await b.click();
        if (button === 'world-idea') await page.getByTestId('world-idea-hear').click();
        await page.waitForTimeout(700);
        const r = await last(page);
        check(r.src && r.src.includes('/voice/' + lang + '/') && r.d > 0.5 && r.t > 0 && !r.device && !errors.length, `${lang} ${route} ${r.src ? r.src.split('/voice/')[1] : 'silent'} ${r.d ? r.d.toFixed(1) + 's' : ''} music ${r.music} ${errors.join('|')}`);
      } catch (e) { check(false, `${lang} ${route} ${e.message.split('\n')[0]}`); }
      await page.close();
    }
  }));
  await browser.close();
  console.log(bad ? `${bad} BAD` : 'all fine');
  process.exit(bad ? 1 : 0);
})();
