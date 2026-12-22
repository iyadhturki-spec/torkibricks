// App icons and loading picture, drawn from the mascot file (assets/mascot/turki.svg). Run: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const uri = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'assets/mascot/turki.svg')).toString('base64');
const FACE = '#F6B93B';
const STUD = '#E9A621';
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  // `wide`: how wide the whole figure is drawn, as a share of the picture; `top`: where it starts.
  const draw = async (file, size, { back, wide, top, white, whole } = {}) => {
    await page.setViewportSize({ width: size, height: size });
    const studs = `radial-gradient(circle, ${STUD} 0 27%, transparent 28%) 0 0 / ${size / 6}px ${size / 6}px, ${FACE}`;
    await page.setContent(`<body style="margin:0;width:${size}px;height:${size}px;overflow:hidden;position:relative;background:${back ? studs : 'transparent'}">${
      wide ? `<img src="${uri}" style="position:absolute;left:50%;transform:translateX(-50%);top:${top * size}px;${whole ? `height:${size * 0.96}px` : `width:${wide * size}px`};${white ? 'filter:brightness(0) invert(1)' : ''}">` : ''}</body>`);
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    await page.screenshot({ path: path.join(root, file), omitBackground: true });
  };
  await draw('assets/images/icon.png', 1024, { back: true, wide: 1.8, top: -0.12 });
  await draw('assets/images/android-icon-background.png', 512, { back: true });
  // Android trims the edges of these to a circle or a rounded square: the face stays in the middle.
  await draw('assets/images/android-icon-foreground.png', 512, { wide: 1.25, top: 0.06 });
  await draw('assets/images/android-icon-monochrome.png', 432, { wide: 1.25, top: 0.06, white: true });
  await draw('assets/images/splash-icon.png', 480, { wide: 1, top: 0.02, whole: true });
  await draw('assets/images/favicon.png', 48, { back: true, wide: 1.8, top: -0.12 });
  await draw('public/icon-512.png', 512, { back: true, wide: 1.8, top: -0.12 });
  await draw('public/icon-192.png', 192, { back: true, wide: 1.8, top: -0.12 });
  await draw('public/apple-touch-icon.png', 180, { back: true, wide: 1.8, top: -0.12 });
  await browser.close();
})();
