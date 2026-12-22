// The phone app's 3D table, as packed into the app: `npx expo export -p android --output-dir <dir>`, then
// `node tools/phonetable.js <dir>`. Plays the part of the phone app around the web view: hands the table its
// props as plain data, answers what it reports, and checks that taps, drags, marks and the shelf come through.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const dir = path.resolve(process.argv[2] || 'dist-android', 'www.bundle');
const html = fs.readdirSync(dir).find((f) => f.endsWith('.html'));
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 358, height: 460 }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  const check = (ok, what) => { console.log(ok ? 'ok   ' : 'FAIL ', what); if (!ok) errors.push(what); };

  const functions = ['onCommit', 'onPick', 'onNote', 'onSpot', 'onPhoto', 'onWalkDone'];
  let props = {
    bricks: [], drop: null, picked: null, mode: 'add', piece: { color: 'red', w: 4, d: 2 }, full: false, height: 460, language: 'en', size: 12,
    fixed: [], water: [], actors: [{ id: 'torki', tint: 'blue', hat: 'torki', x: 1, y: 10, layer: 0 }], blocked: [{ x: 1, y: 10, layer: 0 }], photo: 'x.png',
  };
  const calls = [];
  const send = (more) => {
    props = { ...props, ...more };
    const detail = JSON.stringify({ detail: { type: '$$props', data: { names: functions, props } } });
    return page.evaluate((d) => void window.dispatchEvent(new CustomEvent('$$dom_event', JSON.parse(d))), detail);
  };
  await page.exposeFunction('__toApp', async (raw) => {
    const { type, data } = JSON.parse(raw);
    if (type !== '$$native_action') return;
    calls.push([data.actionId, ...data.args]);
    if (data.actionId === 'onCommit') await send({ bricks: data.args[0], picked: data.args[1], drop: data.args[2] });
    if (data.actionId === 'onPick') await send({ picked: data.args[0] });
  });
  await page.addInitScript((initial) => {
    window.ReactNativeWebView = { injectedObjectJson: () => initial, postMessage: (m) => void window.__toApp(m) };
  }, JSON.stringify({ EXPO_DOM_HOST_OS: 'android', initialProps: { names: functions, props } }));

  await page.goto('file://' + path.join(dir, html));
  await page.waitForSelector('[data-testid="b3d-canvas"]', { timeout: 20000 });
  await page.waitForTimeout(800);
  const box = await page.locator('[data-testid="b3d-canvas"]').boundingBox();
  check(box.width === 358 && box.height === 460 && box.x === 0 && box.y === 0, `the table fills the web view (${JSON.stringify(box)})`);
  check(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight), 'nothing to scroll inside the web view');

  const point = (x, y, l = 0) => page.evaluate(([a, b, c]) => globalThis.__torkiScene.toScreen(a, b, c), [x, y, l]);
  const tap = async (x, y, l) => { const p = await point(x, y, l); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(350); };
  const last = (name) => calls.filter((c) => c[0] === name).pop();
  const cdp = await page.context().newCDPSession(page);
  const drag = async (from, to) => {
    const a = await point(...from); const b = await point(...to);
    const at = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
    await at('touchStart', a);
    for (let i = 1; i <= 8; i++) await at('touchMove', { x: a.x + ((b.x - a.x) * i) / 8, y: a.y + ((b.y - a.y) * i) / 8 });
    await at('touchEnd'); await page.waitForTimeout(400);
  };

  await tap(6, 5);
  check(props.bricks.length === 1 && props.drop === props.bricks[0].id, 'a tap puts a brick down');
  await tap(props.bricks[0].x + 1, props.bricks[0].y + 1, 3);
  check(props.bricks.length === 2 && props.bricks[1].z === 3, 'a tap on it stacks a second one');
  await page.screenshot({ path: path.join(__dirname, 'shots', 'phonetable.png') });
  const top = props.bricks[1];
  await send({ mode: 'move', picked: null }); await page.waitForTimeout(200);
  await drag([top.x + 1, top.y + 1, 6], [9, 10, 0]);
  const moved = props.bricks.find((b) => b.id === top.id);
  check(moved.z === 0 && moved.y !== top.y, `a finger drags a brick off the stack (to ${moved.x},${moved.y},${moved.z})`);
  check(props.picked === null, 'after the drag the hand is empty');
  await send({ mode: 'add' }); await page.waitForTimeout(200);
  const n = props.bricks.length;
  await tap(1.5, 10.5);
  check(props.bricks.length === n && last('onNote')?.[1] === 'busy', 'no brick on a friend, and the app is told why');
  await send({ mode: 'place', spot: {} }); await page.waitForTimeout(200);
  await tap(10.5, 2.5);
  check(JSON.stringify(last('onSpot')?.[1]) === '{"x":10,"y":2}', 'marking a stud reaches the app (worlds and own missions)');
  await send({ mode: 'shelf', spot: undefined, stampModel: [{ x: 0, y: 0, z: 0, w: 2, d: 2, color: 'blue' }] }); await page.waitForTimeout(200);
  await tap(10, 2);
  check(props.bricks.length === n + 1 && props.bricks[n].color === 'blue', 'a shelf model is put down');
  // Sending the same things again must not rebuild the scene.
  await page.evaluate(() => { const s = globalThis.__torkiScene; globalThis.__rebuilt = 0; for (const k of ['setTerrain', 'setActors', 'setBricks', 'setWater']) { const f = s[k].bind(s); s[k] = (...a) => { globalThis.__rebuilt++; return f(...a); }; } });
  await send({}); await send({}); await page.waitForTimeout(300);
  check((await page.evaluate(() => globalThis.__rebuilt)) === 0, 'unchanged props do not redraw the scene');
  await send({ walk: { key: 1, actorId: 'torki', path: [{ x: 1, y: 10, layer: 0 }, { x: 2, y: 10, layer: 0 }] } }); await page.waitForTimeout(2500);
  check(Boolean(last('onWalkDone')), 'the app hears when a friend has arrived');
  check((await page.locator('[data-testid="b3d-photo"]').count()) === 0, 'no photo button inside the app');
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
  process.exitCode = errors.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
