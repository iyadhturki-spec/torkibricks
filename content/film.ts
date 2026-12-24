/**
 * Draws the videos, the channel pictures and the pictures for the cards. Runs in a browser page
 * opened by render.js. It borrows the game's own 3D table, so the bricks look exactly as in the
 * app, but moves its own clock: frame(t) always gives the same picture for the same moment.
 */
import * as THREE from 'three';

import { BrickScene } from '@/game/three/scene';
import { views } from '@/game/workshop';
import { topOf, type Brick } from '@/domain/challenges';
import { brick as brickColors, type BrickColor } from '@/design/tokens';

import { BUILDS, changed, type BuildId, type ChangeId } from './builds';
import { BLUEPRINT, BLUEPRINT_END, BLUEPRINT_SAY, BRAND, CHALLENGE, CHALLENGE_END, CHANGED, CHANGED_END, CHANGED_SAY, CHIPS, GUESS, GUESS_END, SERIES, SETS, TRAINS, TRAINS_END, TRAINS_LABEL, type Both, type Lang } from './words';

const W = 1080;
const H = 1920;
const INK = '#2A2542';
const LOOK = {
  challenge: { bg: '#F9CB4B', dot: '#F3BF33', tag: '#F0705A', tagDeep: '#C24A36', tagInk: '#FFFFFF', ink: INK },
  trains: { bg: '#BFE8D4', dot: '#AFDEC7', tag: '#2B8F66', tagDeep: '#1D6B4B', tagInk: '#FFFFFF', ink: INK },
  blueprint: { bg: '#28539B', dot: '#335FA9', tag: '#F9CB4B', tagDeep: '#C08F15', tagInk: INK, ink: '#FFFFFF' },
  changed: { bg: '#DCD0F7', dot: '#D0C1F2', tag: '#7A5AC8', tagDeep: '#573C9C', tagInk: '#FFFFFF', ink: INK },
};
type Series = keyof typeof LOOK;
export const SERIES_OF: Record<string, Series> = {};
for (const id of Object.keys(CHALLENGE)) SERIES_OF[id] = 'challenge';
for (const id of Object.keys(TRAINS)) SERIES_OF[id] = 'trains';
for (const id of Object.keys(BLUEPRINT)) SERIES_OF[id] = 'blueprint';
for (const id of Object.keys(CHANGED)) SERIES_OF[id] = 'changed';
/** From set two on: the challenge is a guessing game and the explainers open with a parent's question. */
const setTwo = (id: string) => !Object.values(SETS[0]).flat().includes(id);

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
/** Grows past its size a little and settles, like a brick pressed home. */
const pop = (t: number) => {
  const u = clamp(t);
  return u === 0 ? 0 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------------------------------------------------------- the 3D table

const FOV = 20;
/** How the camera stands for each build: angle, tilt, and how close (1 = the whole build with air around it). */
const CAMERA: Partial<Record<string, { angle?: number; tilt?: number; zoom?: number }>> = {
  firetruck: { angle: 0.62, tilt: 0.42 },
  penguin: { angle: 0.42, tilt: 0.3 },
  castle: { angle: 0.4, tilt: 0.42 },
  dhow: { angle: 0.38, tilt: 0.32, zoom: 0.94 },
  pyramid: { angle: 0.6, tilt: 0.5 },
  bridge: { angle: 0.45, tilt: 0.36 },
  butterfly: { angle: 0.12, tilt: 1.05 },
  robot: { angle: 0.4, tilt: 0.32, zoom: 0.95 },
  rocket: { angle: 0.35, tilt: 0.26, zoom: 1 },
  lantern: { angle: 0.35, tilt: 0.28, zoom: 1 },
  camel: { angle: 0.12, tilt: 0.22, zoom: 1.04 },
  palm: { angle: 0.45, tilt: 0.3, zoom: 1.06 },
  caterpillar: { angle: -0.15, tilt: 0.42, zoom: 1.2 },
  tower: { angle: 0.55, tilt: 0.3, zoom: 0.86 },
  cake: { angle: 0.785, tilt: 0.5 },
  stairs: { angle: -0.35, tilt: 0.32, zoom: 1.12 },
  house: { angle: 0.42, tilt: 0.42, zoom: 1.08 },
  train: { angle: 0.3, tilt: 0.36, zoom: 1.12 },
};
export const cameraOf = (id: string) => ({ angle: 0.5, tilt: 0.5, zoom: 1, ...CAMERA[id] });

interface Shot {
  bricks: Brick[];
  /** How many are on the table, and how far the last `falling` of them have come down (0 to 1). */
  count: number;
  falling?: number;
  fall?: number;
  /** From how high a piece falls. */
  drop?: number;
  angle: number;
  tilt: number;
  zoom: number;
  scale?: number;
  /** Nearly no perspective, so the build lines up with a flat drawing. */
  flat?: number;
}

class Table {
  canvas = document.createElement('canvas');
  // The scene's own loop never runs here; these are the parts of it the film moves by hand.
  private s: any;
  private key = '';
  constructor(private w: number, private h: number) {
    this.s = new BrickScene(this.canvas);
    this.s.resize(w, h);
    for (const o of this.s.scene.children as THREE.Object3D[]) if ((o as THREE.Mesh).isMesh) o.visible = false;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ color: 0x1a1440, opacity: 0.2 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.s.scene.add(floor);
  }
  /** Where the middle of a piece is on the last picture drawn. */
  where(bricks: Brick[], b: Brick): [number, number] {
    const mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2;
    const p = new THREE.Vector3(b.x + b.w / 2 - mid(bricks.flatMap((o) => [o.x, o.x + o.w])), ((b.z + topOf(b)) / 2) * 0.4, b.y + b.d / 2 - mid(bricks.flatMap((o) => [o.y, o.y + o.d])));
    p.project(this.s.camera);
    return [((p.x + 1) / 2) * this.w, ((1 - p.y) / 2) * this.h];
  }
  draw(shot: Shot): HTMLCanvasElement {
    const { bricks, count } = shot;
    const x0 = Math.min(...bricks.map((b) => b.x));
    const x1 = Math.max(...bricks.map((b) => b.x + b.w));
    const y0 = Math.min(...bricks.map((b) => b.y));
    const y1 = Math.max(...bricks.map((b) => b.y + b.d));
    const top = Math.max(...bricks.map(topOf)) * 0.4;
    const dx = 6 - (x0 + x1) / 2;
    const dy = 6 - (y0 + y1) / 2;
    const falling = (shot.falling ?? 1) < 1 ? (shot.fall ?? 1) : 0;
    const key = `${bricks[0].id}|${count}|${falling}`;
    if (key !== this.key) {
      this.key = key;
      const on = bricks.slice(0, count).map((b) => ({ ...b, x: b.x + dx, y: b.y + dy }));
      this.s.drops.clear();
      for (const b of on.slice(count - falling)) this.s.drops.set(b.id, 0);
      this.s.setBricks(on);
      this.s.drops.clear();
    }
    const t = shot.falling ?? 1;
    for (const mesh of this.s.bricks.children as THREE.Group[]) {
      const f = t < 0.62 ? 1 - (t / 0.62) ** 2 : 0;
      const q = t >= 0.62 ? Math.sin(((t - 0.62) / 0.38) * Math.PI) * 0.08 : 0;
      mesh.position.y = mesh.userData.restY + f * (shot.drop ?? 5);
      mesh.scale.set(1 + q, 1 - q, 1 + q);
    }
    this.s.world.scale.setScalar(Math.max(0.0001, shot.scale ?? 1));
    const cam = this.s.camera as THREE.PerspectiveCamera;
    const fov = mix(FOV, 5, shot.flat ?? 0);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    const r = Math.hypot(x1 - x0, y1 - y0, top) / 2;
    const half = Math.atan(Math.tan((fov * Math.PI) / 360) * Math.min(1, cam.aspect));
    const dist = (r / Math.sin(half)) * 0.9 / shot.zoom;
    const mid = top / 2;
    const up = Math.min(shot.tilt, Math.PI / 2 - 0.0005);
    cam.position.set(Math.sin(shot.angle) * Math.cos(up) * dist, mid + Math.sin(up) * dist, Math.cos(shot.angle) * Math.cos(up) * dist);
    cam.near = 1;
    cam.far = dist * 2;
    cam.updateProjectionMatrix();
    cam.lookAt(0, mid, 0);
    this.s.renderer.render(this.s.scene, cam);
    return this.canvas;
  }
}

const tables = new Map<string, Table>();
const table = (w: number, h: number) => {
  const k = `${w}x${h}`;
  if (!tables.has(k)) tables.set(k, new Table(w, h));
  return tables.get(k)!;
};

// ---------------------------------------------------------------- flat drawing

type Ctx = CanvasRenderingContext2D;
const font = (size: number, weight = 800) => `${weight} ${size}px Baloo`;

function lines(c: Ctx, str: string, max: number): string[] {
  const words = str.split(' ');
  const wrap = (limit: number) => {
    const out: string[] = [];
    let line = '';
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (line && c.measureText(next).width > limit) {
        out.push(line);
        line = w;
      } else line = next;
    }
    return [...out, line];
  };
  // Same number of lines, but as even as they can be.
  const n = wrap(max).length;
  let limit = max;
  while (limit > 80 && wrap(limit - 10).length === n) limit -= 10;
  return wrap(limit);
}

/** Text centred on x, first line's middle at y. Returns the height it took. */
function say(c: Ctx, lang: Lang, str: string, x: number, y: number, size: number, o: { color?: string; weight?: number; max?: number; line?: number; align?: CanvasTextAlign; middle?: boolean } = {}): number {
  c.save();
  c.font = font(size, o.weight ?? 800);
  c.direction = lang === 'ar' ? 'rtl' : 'ltr';
  c.textAlign = o.align ?? 'center';
  c.textBaseline = 'middle';
  c.fillStyle = o.color ?? INK;
  // Arabic letters reach further up and down, so its lines stand further apart.
  const step = size * (o.line ?? 1.06) * (lang === 'ar' ? 1.2 : 1);
  const all = lines(c, str, o.max ?? 860);
  const from = o.middle ? y - ((all.length - 1) * step) / 2 : y;
  // Baloo sits low in its box: lift it so the middle of the letters is the middle of the line.
  all.forEach((l, i) => c.fillText(l, x, from + i * step + size * 0.06));
  c.restore();
  return all.length * step;
}

function slab(c: Ctx, x: number, y: number, w: number, h: number, face: string, deep: string, r = 30, lip = 12) {
  c.fillStyle = deep;
  c.beginPath();
  c.roundRect(x, y + lip, w, h, r);
  c.fill();
  c.fillStyle = face;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function backdrop(c: Ctx, series: Series, w = W, h = H) {
  const look = LOOK[series];
  c.fillStyle = look.bg;
  c.fillRect(0, 0, w, h);
  if (series === 'blueprint') {
    c.strokeStyle = look.dot;
    c.lineWidth = 3;
    c.beginPath();
    for (let x = w % 90 / 2; x < w; x += 90) c.moveTo(x, 0), c.lineTo(x, h);
    for (let y = h % 90 / 2; y < h; y += 90) c.moveTo(0, y), c.lineTo(w, y);
    c.stroke();
    return;
  }
  c.fillStyle = look.dot;
  for (let x = 60; x < w + 40; x += 120) for (let y = 60; y < h + 40; y += 120) {
    c.beginPath();
    c.arc(x, y, 30, 0, 7);
    c.fill();
  }
}

/** The name of the series on a slab, near the top but below what the apps draw over a video. */
function tag(c: Ctx, lang: Lang, series: Series, y = 215) {
  const look = LOOK[series];
  c.font = font(46);
  const w = c.measureText(SERIES[series][lang]).width + 76;
  slab(c, W / 2 - w / 2, y, w, 84, look.tag, look.tagDeep, 26, 10);
  say(c, lang, SERIES[series][lang], W / 2, y + 42, 46, { color: look.tagInk, max: 900 });
}
const mark = (c: Ctx, lang: Lang, series: Series) => say(c, lang, BRAND.name[lang], W / 2, 1590, 44, { color: LOOK[series].ink, weight: 700 });

const CONFETTI: BrickColor[] = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'white'];
/** Little flat bricks thrown up from behind the build. `t` in seconds since the throw. */
function confetti(c: Ctx, t: number, cx: number, cy: number) {
  if (t < 0 || t > 2.6) return;
  for (let i = 0; i < 54; i++) {
    const r = (n: number) => {
      const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const a = -Math.PI / 2 + (r(1) - 0.5) * 2.1;
    const v = 900 + r(2) * 900;
    const x = cx + Math.cos(a) * v * t * 0.75;
    const y = cy + Math.sin(a) * v * t + 900 * t * t;
    c.save();
    c.translate(x, y);
    c.rotate(r(3) * 6 + t * (r(4) - 0.5) * 9);
    c.fillStyle = brickColors[CONFETTI[i % CONFETTI.length]].top;
    c.fillRect(-20, -11, 40, 22);
    c.fillRect(-14, -17, 10, 7);
    c.fillRect(4, -17, 10, 7);
    c.restore();
  }
}

const pics: Record<string, HTMLImageElement> = {};
/** Torki standing with his feet on y. */
function torki(c: Ctx, pose: string, x: number, feet: number, high: number, t = 1) {
  const p = pics[pose];
  const h = high * pop(t);
  const w = (p.width / p.height) * h;
  if (h > 1) c.drawImage(p, x - w / 2, feet - h, w, h);
}

/** Twenty studs that light up as the pieces go on: the counter of the challenge. */
function studs(c: Ctx, count: number, y: number) {
  const cell = 78;
  const w = cell * 10 + 28;
  const x = W / 2 - w / 2;
  slab(c, x, y, w, cell * 2 + 28, '#FFFFFF', '#E3AE28', 30, 14);
  for (let i = 0; i < 20; i++) {
    const cx = x + 14 + cell * (i % 10) + cell / 2;
    const cy = y + 14 + cell * Math.floor(i / 10) + cell / 2;
    c.fillStyle = i < count ? brickColors.red.top : '#EFE6D3';
    c.beginPath();
    c.arc(cx, cy, 28, 0, 7);
    c.fill();
  }
}

type Cells = Map<string, BrickColor>;
/** One flat view. Cells are a stud wide; from the side they are a plate high. The bottom left corner sits at x, y. */
function flatView(c: Ctx, cells: Cells, kind: 'top' | 'front' | 'side', x: number, y: number, u: number) {
  const keys = [...cells.keys()].map((k) => k.split(',').map(Number));
  const rows = Math.max(...keys.map((k) => k[1])) + 1;
  const ch = kind === 'top' ? u : u * 0.4;
  const at = (col: number, row: number): [number, number] => [x + col * u, kind === 'top' ? y - (rows - row) * ch : y - (row + 1) * ch];
  for (const [k, colour] of cells) {
    const [col, row] = k.split(',').map(Number);
    const [px, py] = at(col, row);
    c.fillStyle = brickColors[colour].top;
    c.fillRect(px - 0.5, py - 0.5, u + 1, ch + 1);
  }
  // A line wherever the colour changes or the shape ends.
  c.strokeStyle = INK;
  c.lineWidth = Math.max(4, u * 0.07);
  c.lineCap = 'round';
  c.beginPath();
  for (const [k, colour] of cells) {
    const [col, row] = k.split(',').map(Number);
    const [px, py] = at(col, row);
    const down = kind === 'top' ? 1 : -1;
    if (cells.get(`${col - 1},${row}`) !== colour) c.moveTo(px, py), c.lineTo(px, py + ch);
    if (cells.get(`${col + 1},${row}`) !== colour) c.moveTo(px + u, py), c.lineTo(px + u, py + ch);
    if (cells.get(`${col},${row - down}`) !== colour) c.moveTo(px, py), c.lineTo(px + u, py);
    if (cells.get(`${col},${row + down}`) !== colour) c.moveTo(px, py + ch), c.lineTo(px + u, py + ch);
  }
  c.stroke();
}
const sizeOf = (cells: Cells) => {
  const k = [...cells.keys()].map((s) => s.split(',').map(Number));
  return [Math.max(...k.map((a) => a[0])) + 1, Math.max(...k.map((a) => a[1])) + 1];
};
/** A white card with one view in it and its name underneath. */
function viewCard(c: Ctx, lang: Lang, id: BuildId, kind: 'top' | 'front' | 'side', x: number, y: number, s: number, o: { on?: boolean; u?: number } = {}) {
  const cells = views(BUILDS[id])[kind];
  const [cols, rows] = sizeOf(cells);
  const label = s * 0.17;
  slab(c, x, y, s, s, o.on ? '#F9CB4B' : '#FFFFFF', o.on ? '#C08F15' : '#B9CBE8', s * 0.08, s * 0.03);
  const inner = s * 0.06;
  if (o.on) {
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.roundRect(x + inner / 2, y + inner / 2, s - inner, s - label - inner / 2, s * 0.06);
    c.fill();
  }
  const u = o.u ?? 40;
  const h = rows * (kind === 'top' ? u : u * 0.4);
  flatView(c, cells, kind, x + s / 2 - (cols * u) / 2, y + (s - label) / 2 + h / 2 + s * 0.015, u);
  say(c, lang, BLUEPRINT_SAY[kind][lang], x + s / 2, y + s - label * 0.55, s * 0.095, { weight: 700, max: s });
}
/** One scale for all three views of a build, so the child can compare them. */
const scaleFor = (id: BuildId, s: number) => {
  const v = views(BUILDS[id]);
  const [tw, th] = sizeOf(v.top);
  const [, fh] = sizeOf(v.front);
  return (s * 0.66) / Math.max(tw, th, fh * 0.4);
};

function endCard(c: Ctx, lang: Lang, series: Series, words: { big: Both; small: Both }, t: number) {
  const look = LOOK[series];
  backdrop(c, series);
  tag(c, lang, series);
  const h = say(c, lang, words.big[lang], W / 2, 430, 118 , { color: look.ink, max: 900, line: 1.0 });
  say(c, lang, words.small[lang], W / 2, 430 + h + 6, 56, { color: look.ink, weight: 700, max: 840 });
  // Torki takes the room the words leave him.
  torki(c, 'turki', W / 2 + 20, 1395, Math.min(730, 1395 - (430 + h + 6) - 70), t / 0.45);
  c.font = font(76);
  const w = Math.max(560, c.measureText(BRAND.name[lang]).width + 130);
  slab(c, W / 2 - w / 2, 1385, w, 128, '#FFFFFF', series === 'blueprint' ? '#B9CBE8' : series === 'trains' ? '#8CC7A9' : series === 'changed' ? '#B9A6E8' : '#E3AE28', 34, 14);
  say(c, lang, BRAND.name[lang], W / 2, 1449, 76);
}

// ---------------------------------------------------------------- the videos

export interface Cue {
  t: number;
  sound: 'click' | 'cheer' | 'pop';
}
interface Film {
  seconds: number;
  cues: Cue[];
  /** The moment used as the cover picture. */
  cover: number;
  frame(t: number, out: Record<Lang, Ctx>): void;
}
const LANGS: Lang[] = ['en', 'ar'];
const T3 = { w: 1080, h: 760 };
/** A square picture with more sky, so a falling piece is not cut off above. `h` is the height the build is sized for. */
const tall = (h: number) => ({ zoom: h / 1080, up: (1080 - h) / 2 });
const FALL = 0.3;

/** Which pieces are on the table at a time, when piece i is let go at starts[i]. */
const placing = (starts: number[], t: number) => {
  const count = starts.filter((s) => s <= t).length;
  const last = count ? starts[count - 1] : 0;
  return { count, fall: count ? starts.filter((s) => s === last).length : 0, falling: count ? clamp((t - last) / FALL) : 1 };
};

function challenge(id: keyof typeof CHALLENGE): Film {
  const bricks = BUILDS[id];
  const cam = cameraOf(id);
  const step = 0.5;
  const from = 3.2;
  const starts = bricks.map((_, i) => from + i * step);
  const built = from + 20 * step + 0.1;
  const end = built + 4.2;
  return {
    seconds: end + 3.6,
    cover: 1.2,
    cues: [...starts.map((s) => ({ t: s + FALL * 0.62, sound: 'click' as const })), { t: built + 0.1, sound: 'cheer' }, { t: end + 0.1, sound: 'pop' }],
    frame(t, out) {
      if (t >= end) return LANGS.forEach((l) => endCard(out[l], l, 'challenge', CHALLENGE_END, t - end));
      const hook = t < from - 0.1;
      const p = hook ? { count: 20, fall: 0, falling: 1 } : placing(starts, t);
      const spin = hook ? -0.35 + t * 0.22 : t < built ? mix(-0.25, 0.25, (t - from) / (built - from)) : 0.25 + ease((t - built) / 3.6) * Math.PI * 2;
      const shot = table(T3.w, T3.h).draw({ bricks, ...p, angle: cam.angle + spin, tilt: cam.tilt, zoom: cam.zoom, scale: hook ? 1 - ease((t - (from - 0.4)) / 0.28) : 1 });
      for (const l of LANGS) {
        const c = out[l];
        backdrop(c, 'challenge');
        if (t >= built) confetti(c, t - built - 0.1, W / 2, 900);
        c.drawImage(shot, 0, hook ? 600 : 540);
        tag(c, l, 'challenge');
        if (hook) say(c, l, CHALLENGE[id].hook[l], W / 2, 390, 88, { max: 900, line: 1.0 });
        else {
          say(c, l, CHALLENGE[id].name[l], W / 2, 400, 104, { max: 900 });
        }
        if (!hook) studs(c, starts.filter((s) => s + FALL * 0.62 <= t).length, 1345);
        else studs(c, 20, 1345);
        mark(c, l, 'challenge');
      }
    },
  };
}

/** The same twenty pieces as a guessing game: the build starts at once, speeds up, and the name comes last. */
function guess(id: keyof typeof CHALLENGE): Film {
  const bricks = BUILDS[id];
  const cam = cameraOf(id);
  const starts: number[] = [];
  let at = 0.5;
  bricks.forEach((_, i) => {
    starts.push(at);
    at += i === 16 ? 1.5 : mix(0.78, 0.5, i / 19);
  });
  const lastGuess = starts[16] + 0.5;
  const built = starts[19] + 0.75;
  const end = built + 4;
  return {
    seconds: end + 3.2,
    cover: starts[9] + 0.4,
    cues: [...starts.map((s) => ({ t: s + FALL * 0.62, sound: 'click' as const })), { t: lastGuess, sound: 'pop' }, { t: built, sound: 'cheer' }, { t: end + 0.1, sound: 'pop' }],
    frame(t, out) {
      if (t >= end) return LANGS.forEach((l) => endCard(out[l], l, 'challenge', GUESS_END, t - end));
      const spin = t < built ? mix(-0.55, 0.15, t / built) : 0.15 + ease((t - built) / 3.6) * Math.PI * 2;
      const p = placing(starts, t);
      const shot = p.count ? table(1080, 1080).draw({ bricks, ...p, angle: cam.angle + spin, tilt: cam.tilt, zoom: cam.zoom * tall(840).zoom, drop: 3 }) : null;
      for (const l of LANGS) {
        const c = out[l];
        backdrop(c, 'challenge');
        if (t >= built) confetti(c, t - built - 0.1, W / 2, 900);
        if (shot) c.drawImage(shot, 0, 480 - tall(840).up);
        tag(c, l, 'challenge');
        const [line, since] = t >= built ? [CHALLENGE[id].name, built] : t >= lastGuess ? [GUESS.last, lastGuess] : [GUESS.ask, -1];
        const k = pop((t - since) / 0.35);
        c.save();
        c.translate(W / 2, 400);
        c.scale(k, k);
        say(c, l, line[l], 0, 0, t >= built ? 124 : 100, { max: 960 });
        c.restore();
        studs(c, starts.filter((s) => s + FALL * 0.62 <= t).length, 1345);
        mark(c, l, 'challenge');
      }
    },
  };
}

function trains(id: keyof typeof TRAINS): Film {
  const bricks = BUILDS[id];
  const w = TRAINS[id];
  const cam = cameraOf(id);
  const two = setTwo(id);
  const chips = CHIPS[id];
  const at = two ? { why: 3.4, school: 14.6, home: 20, end: 25.8 } : { why: 4.2, school: 14.6, home: 20.2, end: 26.4 };
  // The butterfly grows in pairs, and so do the robot's legs: twins land together.
  const twins = (i: number) => i > 0 && !chips && bricks[i].z === bricks[i - 1].z && bricks[i].color === bricks[i - 1].color && bricks[i].w === bricks[i - 1].w && bricks[i].d === bricks[i - 1].d && bricks[i].kind === bricks[i - 1].kind;
  const groups: number[] = [];
  let g = -1;
  bricks.forEach((_, i) => {
    const pair = twins(i) && groups.filter((k) => k === g).length < 2;
    if (!pair) g++;
    groups.push(g);
  });
  const wait = chips?.wait ? 2.2 : 0;
  const gap = (at.school - at.why - 1.2 - wait) / (g + 1);
  const starts = groups.map((k, i) => at.why + 0.5 + k * gap + (chips?.wait !== undefined && i >= chips.wait ? wait : 0));
  return {
    seconds: at.end + 3.8,
    cover: 1.6,
    cues: [...[...new Set(starts)].map((s) => ({ t: s + FALL * 0.62, sound: 'click' as const })), { t: at.why, sound: 'pop' }, { t: at.school, sound: 'pop' }, { t: at.home, sound: 'pop' }, { t: at.end + 0.1, sound: 'cheer' }],
    frame(t, out) {
      if (t >= at.end) return LANGS.forEach((l) => endCard(out[l], l, 'trains', TRAINS_END, t - at.end));
      const hook = t < at.why;
      const p = hook ? { count: bricks.length, fall: 0, falling: 1 } : placing(starts, t);
      const spin = hook ? -0.3 + t * 0.14 : t < at.school ? mix(-0.3, 0.2, (t - at.why) / (at.school - at.why)) : 0.2 + Math.sin((t - at.school) * 0.45) * 0.45;
      const shot = table(1080, two ? 1080 : 760).draw({ bricks, ...p, angle: cam.angle + spin * (id === 'butterfly' ? 0.4 : 1), tilt: cam.tilt, zoom: cam.zoom * (two ? tall(760).zoom : 1), drop: two ? 3 : 5, scale: hook ? 1 - ease((t - (at.why - 0.35)) / 0.28) : 1 });
      const beat = hook ? 0 : t < at.school ? at.why : t < at.home ? at.school : at.home;
      for (const l of LANGS) {
        const c = out[l];
        backdrop(c, 'trains');
        c.drawImage(shot, 0, (hook ? (two ? 600 : 660) : chips ? mix(545, 495, ease((t - at.school + 0.3) / 0.3)) : 495) - (two ? tall(760).up : 0));
        tag(c, l, 'trains');
        if (hook) {
          say(c, l, w.hook[l], W / 2, two ? 385 : 400, 92, { max: two ? 940 : 880, line: 1.0 });
          if (two) torki(c, 'listen', l === 'ar' ? 230 : 850, 1560, 400, (t + 0.2) / 0.4);
        } else {
          say(c, l, w.skill[l], W / 2, 405, 112, { max: 940 });
          if (chips && t < at.school - 0.3) {
            // The word of the piece that is going on, or a question mark while the viewer answers.
            const i = starts.filter((s) => s <= t).length - 1;
            const asking = chips.wait !== undefined && i === chips.wait - 1 && t > starts[i] + gap;
            const word = asking ? { en: '?', ar: '؟' } : chips.say[i - chips.from];
            if (word) {
              const since = asking ? starts[i] + gap : starts[i];
              c.font = font(64);
              const wide = Math.max(150, c.measureText(word[l]).width + 80);
              const face = brickColors[bricks[i].color];
              const dark = ['red', 'blue', 'purple', 'green'].includes(bricks[i].color);
              const s = pop((t - since) / 0.25);
              c.save();
              c.translate(W / 2, 545);
              c.scale(s, s);
              slab(c, -wide / 2, -50, wide, 100, asking ? '#FFFFFF' : face.top, asking ? '#8CC7A9' : face.dark, 28, 11);
              say(c, l, word[l], 0, 0, 64, { color: dark && !asking ? '#FFFFFF' : INK });
              c.restore();
            }
          }
          const text = beat === at.why ? w.why[l] : beat === at.school ? w.school[l] : w.home[l];
          const label = beat === at.why ? null : beat === at.school ? TRAINS_LABEL.school[l] : TRAINS_LABEL.home[l];
          const k = pop((t - beat) / 0.35);
          c.save();
          c.translate(W / 2, 1400);
          c.scale(k, k);
          c.translate(-W / 2, -1400);
          slab(c, 90, 1270, 900, 262, '#FFFFFF', '#8CC7A9', 36, 14);
          if (label) say(c, l, label, W / 2, 1322, 46, { color: beat === at.school ? '#2F74BE' : '#2B8F66' });
          say(c, l, text, W / 2, label ? 1435 : 1401, 52, { weight: 700, max: 820, line: 1.18, middle: true });
          c.restore();
        }
        mark(c, l, 'trains');
      }
    },
  };
}

function blueprint(id: keyof typeof BLUEPRINT): Film {
  const bricks = BUILDS[id];
  const cards = 0.9;
  const think = 4.6;
  const thinkFor = 6;
  const from = think + thinkFor + 0.9;
  const step = 0.42;
  const starts = bricks.map((_, i) => from + i * step);
  const looks = from + bricks.length * step + 0.7;
  const each = 1.9;
  const done = looks + each * 3;
  const end = done + 2.8;
  // Where the camera goes: round the build, then square in front of each drawing in turn.
  const stops = [
    { t: from, angle: 0.55, tilt: 0.5, flat: 0 },
    { t: looks - 0.1, angle: 0.75, tilt: 0.5, flat: 0 },
    { t: looks + 0.6, angle: 0, tilt: 0, flat: 1 },
    { t: looks + each, angle: 0, tilt: 0, flat: 1 },
    { t: looks + each + 0.6, angle: Math.PI / 2, tilt: 0, flat: 1 },
    { t: looks + each * 2, angle: Math.PI / 2, tilt: 0, flat: 1 },
    { t: looks + each * 2 + 0.6, angle: 0, tilt: Math.PI / 2, flat: 1 },
    { t: done, angle: 0, tilt: Math.PI / 2, flat: 1 },
    { t: done + 0.8, angle: 0.55, tilt: 0.5, flat: 0 },
    { t: end + 1, angle: 1.0, tilt: 0.5, flat: 0 },
  ];
  const kinds = ['top', 'front', 'side'] as const;
  return {
    seconds: end + 3.6,
    cover: 4.4,
    cues: [
      ...[0, 1, 2].map((i) => ({ t: cards + i * 0.55, sound: 'pop' as const })),
      ...starts.map((s) => ({ t: s + FALL * 0.62, sound: 'click' as const })),
      { t: done + 0.5, sound: 'cheer' },
      { t: end + 0.1, sound: 'pop' },
    ],
    frame(t, out) {
      if (t >= end) return LANGS.forEach((l) => endCard(out[l], l, 'blueprint', BLUEPRINT_END, t - end));
      // The words and Torki leave first, then the cards have a clear way to their row.
      const gone = clamp((t - think - thinkFor) / 0.25);
      const move = ease((t - think - thinkFor - 0.2) / 0.65);
      let shot: HTMLCanvasElement | null = null;
      if (t >= from) {
        const i = Math.max(0, stops.findIndex((s) => s.t > t) - 1);
        const [a, b] = [stops[i], stops[i + 1]];
        const k = ease((t - a.t) / (b.t - a.t));
        shot = table(T3.w, 760).draw({ bricks, ...placing(starts, t), angle: mix(a.angle, b.angle, k), tilt: mix(a.tilt, b.tilt, k), zoom: 0.98, flat: mix(a.flat, b.flat, k) });
      }
      const looking = t < looks || t >= done ? null : (['front', 'side', 'top'] as const)[Math.floor((t - looks) / each)];
      for (const l of LANGS) {
        const c = out[l];
        backdrop(c, 'blueprint');
        tag(c, l, 'blueprint');
        if (gone < 1) {
          c.globalAlpha = 1 - gone;
          say(c, l, BLUEPRINT_SAY.ask[l], W / 2, 385, 72, { color: '#FFFFFF', max: 900, line: 1.02 });
          c.globalAlpha = 1;
        }
        // Above on the left, front under it, right side next to the front: the way plans are drawn.
        const home = { top: [100, 535], front: [100, 985], side: [550, 985] };
        const row = { front: [85, 345], side: [395, 345], top: [705, 345] };
        kinds.forEach((kind, i) => {
          const k = pop((t - cards - i * 0.55) / 0.4);
          if (k <= 0) return;
          const s = mix(430, 290, move);
          const x = mix(home[kind][0], row[kind][0], move);
          const y = mix(home[kind][1] - (kind === 'top' ? 14 : 0), row[kind][1], move);
          c.save();
          c.translate(x + s / 2, y + s / 2);
          c.scale(k, k);
          c.translate(-x - s / 2, -y - s / 2);
          viewCard(c, l, id, kind, x, y, s, { u: scaleFor(id, s), on: looking === kind });
          c.restore();
        });
        if (gone < 1) {
          c.globalAlpha = 1 - gone;
          // The empty corner holds the level and Torki, thinking along.
          say(c, l, BLUEPRINT[id].level[l], 765, 575, 60, { color: '#F9CB4B' });
          torki(c, 'listen', 765, 965, 340, (t - 0.2) / 0.4);
          if (t >= think) {
            const left = 1 - clamp((t - think) / thinkFor);
            slab(c, 100, 1455, 880, 34, '#1E417D', '#1E417D', 17, 0);
            c.fillStyle = '#F9CB4B';
            c.beginPath();
            c.roundRect(l === 'ar' ? 100 + 880 * (1 - left) : 100, 1455, Math.max(34, 880 * left), 34, 17);
            c.fill();
            say(c, l, BLUEPRINT_SAY.think[l], W / 2, 1530, 42, { color: '#FFFFFF', weight: 700 });
          }
          c.globalAlpha = 1;
        }
        if (t >= done + 0.4) confetti(c, t - done - 0.5, W / 2, 1100);
        if (shot) c.drawImage(shot, 0, 745);
        if (move >= 1) mark(c, l, 'blueprint');
      }
    },
  };
}

/** Look, hide, find the one thing that is different. Two rounds. */
function whatChanged(id: ChangeId): Film {
  const before = BUILDS[id];
  const cam = cameraOf(id);
  // One round: look until `hide`, a curtain until `ask`, think until `show`, then the answer.
  const len = { look: 4.2, hide: 1.3, ask: 5.6, show: 3.2 };
  const whole = len.look + len.hide + len.ask + len.show;
  const from = 0.2;
  const end = from + whole * 2;
  const rounds = ([0, 1] as const).map((r) => {
    const after = changed(id, r);
    const old = new Map(before.map((b) => [`${b.id}~${r + 1}`, b]));
    // What to circle: the pieces that are new or moved, or the place a piece has left.
    const moved = after.filter((b) => ['x', 'y', 'z', 'color'].some((k) => (b as any)[k] !== (old.get(b.id) as any)[k]));
    const lost = before.filter((b) => !after.some((a) => a.id === `${b.id}~${r + 1}`));
    return { after, marks: [...moved, ...lost], t: from + r * whole };
  });
  return {
    seconds: end + 3.4,
    cover: from + 1.5,
    cues: rounds.flatMap((r) => [
      { t: r.t + 0.05, sound: 'pop' as const },
      { t: r.t + len.look, sound: 'pop' as const },
      { t: r.t + len.look + len.hide, sound: 'pop' as const },
      { t: r.t + len.look + len.hide + len.ask, sound: 'cheer' as const },
    ]).concat({ t: end + 0.1, sound: 'pop' }),
    frame(t, out) {
      if (t >= end) return LANGS.forEach((l) => endCard(out[l], l, 'changed', CHANGED_END, t - end));
      const n = t < rounds[1].t ? 0 : 1;
      const r = rounds[n];
      const u = Math.max(0, t - r.t);
      const hide = len.look;
      const ask = hide + len.hide;
      const show = ask + len.ask;
      // During the answer the two pictures take turns, starting with the one from before.
      const old = u < hide + len.hide / 2 || (u >= show && Math.floor((u - show) / 0.8) % 2 === 0);
      const bricks = old ? before : r.after;
      const tb = table(T3.w, 800);
      const shot = tb.draw({ bricks, count: bricks.length, angle: cam.angle, tilt: cam.tilt, zoom: cam.zoom });
      const rings = u >= show ? r.marks.map((b) => tb.where(bricks, b)) : [];
      const top = 520;
      const shut = Math.min(ease((u - hide + 0.3) / 0.3), 1 - ease((u - ask) / 0.3));
      const [word, since] = u < hide ? [n ? CHANGED_SAY.again : CHANGED_SAY.look, 0] : u < ask ? [CHANGED_SAY.hide, hide] : u < show ? [CHANGED_SAY.ask, ask] : [CHANGED[id].answers[n], show];
      for (const l of LANGS) {
        const c = out[l];
        backdrop(c, 'changed');
        c.drawImage(shot, 0, top);
        if (shut > 0) {
          // A roller blind in the colour of the series.
          c.save();
          c.beginPath();
          c.rect(60, top - 10, 960, 830);
          c.clip();
          slab(c, 60, top - 10 - 840 * (1 - shut), 960, 800, '#7A5AC8', '#573C9C', 40, 16);
          say(c, l, l === 'ar' ? '؟' : '?', W / 2, top + 390 - 840 * (1 - shut), 360, { color: '#FFFFFF' });
          c.restore();
        }
        for (const [x, y] of rings) {
          const s = 1 + 0.08 * Math.sin((u - show) * 7);
          for (const [color, wide] of [['#FFFFFF', 22], ['#F0705A', 12]] as const) {
            c.strokeStyle = color;
            c.lineWidth = wide;
            c.beginPath();
            c.arc(x, top + y, 105 * s, 0, 7);
            c.stroke();
          }
        }
        tag(c, l, 'changed');
        const k = n === 0 && u < hide ? 1 : pop((t - r.t - since) / 0.3);
        c.save();
        c.translate(W / 2, 420);
        c.scale(k, k);
        say(c, l, word[l], 0, 0, u >= show || word === CHANGED_SAY.again ? 78 : 96, { max: 940, line: 1.0, middle: true });
        c.restore();
        if (u < hide || (u >= ask && u < show)) {
          const left = u < hide ? 1 - u / hide : 1 - (u - ask) / len.ask;
          slab(c, 100, 1400, 880, 34, '#C3B2EC', '#C3B2EC', 17, 0);
          c.fillStyle = '#7A5AC8';
          c.beginPath();
          c.roundRect(l === 'ar' ? 100 + 880 * (1 - left) : 100, 1400, Math.max(34, 880 * left), 34, 17);
          c.fill();
          if (u >= ask) say(c, l, BLUEPRINT_SAY.think[l], W / 2, 1490, 42, { weight: 700 });
        }
        if (u >= show) {
          const side = old ? CHANGED_SAY.before[l] : CHANGED_SAY.after[l];
          slab(c, W / 2 - 130, 1385, 260, 100, old ? '#FFFFFF' : '#F9CB4B', old ? '#B9A6E8' : '#C08F15', 28, 11);
          say(c, l, side, W / 2, 1435, 58);
        }
        mark(c, l, 'changed');
      }
    },
  };
}

export const FILMS: Record<string, () => Film> = {};
for (const id of Object.keys(CHALLENGE)) FILMS[id] = () => (setTwo(id) ? guess : challenge)(id as keyof typeof CHALLENGE);
for (const id of Object.keys(CHANGED)) FILMS[id] = () => whatChanged(id as ChangeId);
for (const id of Object.keys(TRAINS)) FILMS[id] = () => trains(id as keyof typeof TRAINS);
for (const id of Object.keys(BLUEPRINT)) FILMS[id] = () => blueprint(id as keyof typeof BLUEPRINT);

// ---------------------------------------------------------------- what render.js calls

const sheet = (w: number, h: number) => {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  return el;
};
const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = no;
    i.src = src;
  });

let film: Film;
const pages = { en: sheet(W, H), ar: sheet(W, H) };
const ctx = { en: pages.en.getContext('2d')!, ar: pages.ar.getContext('2d')! };

const api = {
  async ready() {
    for (const [w, f] of [[700, 'bold'], [800, 'black']] as const) {
      const face = new FontFace('Baloo', `url(/font-${f}.ttf)`, { weight: String(w) });
      await face.load();
      document.fonts.add(face);
    }
    for (const p of ['cheer', 'dance', 'listen', 'point', 'stand', 'thanks', 'thumb', 'wave']) pics[p] = await load(`/poses/${p}.png`);
    pics.turki = await load('/turki.png');
  },
  open(id: string) {
    film = FILMS[id]();
    return { seconds: film.seconds, cues: film.cues, cover: film.cover };
  },
  frame(t: number, quality = 0.93) {
    film.frame(t, ctx);
    return [pages.en.toDataURL('image/jpeg', quality), pages.ar.toDataURL('image/jpeg', quality)];
  },
  /** One build on nothing, for the cards and the channel pictures. `count` pieces on, the rest left out. */
  build(id: BuildId, count: number, w: number, h: number, o: Partial<Shot> = {}) {
    const cam = cameraOf(id);
    return table(w, h).draw({ bricks: BUILDS[id], count, angle: cam.angle, tilt: cam.tilt, zoom: cam.zoom, ...o }).toDataURL('image/png');
  },
  /** One loose piece, for the parts lists. */
  piece(look: Omit<Brick, 'id' | 'x' | 'y' | 'z'>, w: number, h: number) {
    return table(w, h).draw({ bricks: [{ ...look, id: `piece-${JSON.stringify(look)}`, x: 0, y: 0, z: 0 }], count: 1, angle: 0.5, tilt: 0.55, zoom: 1 }).toDataURL('image/png');
  },
  /** The channel's wide picture. Only the middle 1235 by 338 shows on every screen, so the names stay inside it. */
  banner() {
    const el = sheet(2560, 1440);
    const c = el.getContext('2d')!;
    backdrop(c, 'challenge', 2560, 1440);
    const stand = (id: BuildId, x: number, feet: number, size: number, turn = 0) => {
      const cam = cameraOf(id);
      c.drawImage(table(900, 900).draw({ bricks: BUILDS[id], count: 99, angle: cam.angle + turn, tilt: 0.3, zoom: 1 }), x - size / 2, feet - size * 0.93, size, size);
    };
    // The computer strip is 423 high; the rest only shows on a television.
    stand('firetruck', 210, 960, 440, -0.1);
    stand('penguin', 500, 925, 330);
    stand('castle', 2060, 925, 340);
    stand('dhow', 2360, 908, 385);
    torki(c, 'turki', 830, 888, 332);
    say(c, 'en', BRAND.name.en, 1380, 640, 138, { max: 1000 });
    say(c, 'ar', BRAND.name.ar, 1380, 766, 100, { max: 1000 });
    say(c, 'en', BRAND.tagline.en, 1170, 858, 44, { weight: 700, max: 700 });
    say(c, 'ar', BRAND.tagline.ar, 1595, 858, 44, { weight: 700, max: 700 });
    return el.toDataURL('image/png');
  },
  /** Playlist pictures, one for each series. */
  playlist(series: Series, lang: Lang) {
    const el = sheet(1280, 720);
    const c = el.getContext('2d')!;
    backdrop(c, series, 1280, 720);
    const id: BuildId = series === 'challenge' ? 'castle' : series === 'trains' ? 'pyramid' : series === 'changed' ? 'house' : 'bp4';
    const cam = cameraOf(id);
    const left = lang === 'ar';
    c.drawImage(table(640, 640).draw({ bricks: BUILDS[id], count: 99, angle: cam.angle, tilt: cam.tilt, zoom: 0.98 }), left ? 10 : 630, 40);
    const x = left ? 940 : 340;
    say(c, lang, SERIES[series][lang], x, 330, 104, { color: LOOK[series].ink, max: 580, line: 1.0, middle: true });
    c.font = font(44);
    const w = c.measureText(BRAND.name[lang]).width + 70;
    slab(c, x - w / 2, 570, w, 78, LOOK[series].tag, LOOK[series].tagDeep, 24, 9);
    say(c, lang, BRAND.name[lang], x, 609, 44, { color: LOOK[series].tagInk });
    return el.toDataURL('image/png');
  },
  /** What cards.js needs to know about the builds. */
  facts: () => ({ BUILDS, CHALLENGE, TRAINS, SERIES, BRAND, BLUEPRINT, BLUEPRINT_SAY, TRAINS_LABEL, CHANGED, CHANGED_SAY, SETS }),
  /** A "What changed?" picture for the cards: round 0 or 1, or the build before any change. */
  spot(id: ChangeId, round: 0 | 1 | null, w: number, h: number) {
    const bricks = round === null ? BUILDS[id] : changed(id, round);
    return table(w, h).draw({ bricks, count: 99, ...cameraOf(id) }).toDataURL('image/png');
  },
  views(id: BuildId, kind: 'top' | 'front' | 'side', lang: Lang) {
    const el = sheet(640, 660);
    viewCard(el.getContext('2d')!, lang, id, kind, 4, 4, 620, { u: scaleFor(id, 620) });
    return el.toDataURL('image/png');
  },
};
(globalThis as any).film = api;
export type FilmApi = typeof api;
