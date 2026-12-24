// Shared by the content scripts: bundles film.ts and opens it in a browser page with the fonts and Torki pictures.
// Needs esbuild and playwright: ESBUILD=<folder with esbuild installed> when it is not in this project.
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const esbuild = require(process.env.ESBUILD ? path.join(process.env.ESBUILD, 'node_modules/esbuild') : 'esbuild');
const { chromium } = require('playwright');

async function openFilm() {
  const { outputFiles } = await esbuild.build({ entryPoints: [path.join(__dirname, 'film.ts')], bundle: true, write: false, format: 'iife', alias: { '@': path.join(root, 'src') }, nodePaths: [path.join(root, 'node_modules')] });
  const js = outputFiles[0].contents;
  // The 3D table's own drawing loop is stopped: the film asks for each picture itself.
  const html = '<!doctype html><meta charset="utf-8"><script>window.requestAnimationFrame=()=>0</script><body><script src="/film.js"></script>';
  const font = (f) => path.join(root, 'node_modules/@expo-google-fonts/baloo-bhaijaan-2', f);
  const files = { '/font-bold.ttf': font('700Bold/BalooBhaijaan2_700Bold.ttf'), '/font-black.ttf': font('800ExtraBold/BalooBhaijaan2_800ExtraBold.ttf'), '/turki.png': path.join(root, 'assets/mascot/turki.png') };
  const server = http.createServer((q, s) => {
    if (q.url === '/') return s.setHeader('content-type', 'text/html'), s.end(html);
    if (q.url === '/film.js') return s.setHeader('content-type', 'text/javascript'), s.end(js);
    const m = q.url.match(/^\/poses\/([a-z]+\.png)$/);
    const f = files[q.url] || (m && path.join(root, 'assets/mascot/poses', m[1]));
    if (!f || !fs.existsSync(f)) return (s.statusCode = 404), s.end();
    s.end(fs.readFileSync(f));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext()).newPage();
  page.on('pageerror', (e) => console.error('page:', e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.evaluate(() => film.ready());
  return { page, close: async () => (await browser.close(), server.close()) };
}
module.exports = { openFilm, root };
