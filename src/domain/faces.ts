/**
 * The visible faces of a piece for the flat pictures (BrickView), in the order they are painted.
 * A picture shows the top, the side towards the viewer (+y) and the side to the right (+x).
 * Heights are in plates. Every kind keeps the box it fills in the rules, so pictures and rules agree.
 */
import { topOf, type Brick } from './challenges';

export type FacePaint = 'top' | 'left' | 'right' | 'inside' | 'pane' | 'tyre';
export type P3 = [x: number, y: number, z: number];
export interface Face {
  paint: FacePaint;
  at: P3[];
}

const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Face[] => [
  { paint: 'left', at: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]] },
  { paint: 'right', at: [[x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0]] },
  { paint: 'top', at: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] },
];

const circle = (n: number, spot: (cos: number, sin: number) => P3): P3[] => Array.from({ length: n }, (_, i) => spot(Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)));

export function facesOf(b: Brick): Face[] {
  const kind = b.kind ?? 'brick';
  const { x, y, z, w, d } = b;
  const X = x + w;
  const Y = y + d;
  const T = topOf(b);
  const whole = box(x, y, z, X, Y, T);
  const alongX = w >= d;
  /** A flat shape on the long side that shows: `a` runs along the piece, `up` is the height. */
  const onSide = (paint: FacePaint, shape: [a: number, up: number][], deep = 0): Face => ({ paint, at: shape.map(([a, up]) => (alongX ? [x + a, Y - deep, up] : [X - deep, Y - a, up])) });
  const long = Math.max(w, d);

  if (kind === 'slope') {
    const face = b.face ?? 0;
    const low = z + 0.6;
    const run = face % 2 === 0 ? w : d;
    const flat = run > 1 ? 1 : 0.25;
    // The profile seen from the side: [distance from the high edge, height].
    const profile: [number, number][] = [[0, z], [0, T], [flat, T], [run, low], [run, z]];
    const spot = (a: number, across: 0 | 1, up: number): P3 => (face === 0 ? [x + a, across ? Y : y, up] : face === 2 ? [X - a, across ? Y : y, up] : face === 1 ? [across ? X : x, y + a, up] : [across ? X : x, Y - a, up]);
    const out: Face[] = [
      { paint: face === 0 ? 'right' : 'top', at: [spot(flat, 0, T), spot(flat, 1, T), spot(run, 1, low), spot(run, 0, low)] },
      { paint: 'top', at: [spot(0, 0, T), spot(0, 1, T), spot(flat, 1, T), spot(flat, 0, T)] },
      { paint: face % 2 === 0 ? 'left' : 'right', at: profile.map(([a, up]) => spot(a, 1, up)) },
    ];
    // The upright side across the slope: tall when the slope runs away from the viewer, a low lip when it runs towards him.
    const [end, high] = face === 0 || face === 1 ? [run, low] : [0, T];
    out.push({ paint: face % 2 === 0 ? 'right' : 'left', at: [spot(end, 0, high), spot(end, 1, high), spot(end, 1, z), spot(end, 0, z)] });
    if (face === 1) out[0].paint = 'top';
    return out;
  }
  if (kind === 'round' && w === d) {
    const r = w / 2;
    const ring = (up: number) => circle(28, (c, s): P3 => [x + r + c * r * 0.96, y + r + s * r * 0.96, up]);
    // The side is the band between the two rims, taken where the rims are widest on the picture.
    const wall = (from: number, to: number): P3[] => {
      const at = (turn: number, up: number): P3 => [x + r + Math.cos(turn) * r * 0.96, y + r + Math.sin(turn) * r * 0.96, up];
      const steps = Array.from({ length: 9 }, (_, i) => from + ((to - from) * i) / 8);
      return [...steps.map((s) => at(s, T)), ...steps.reverse().map((s) => at(s, z))];
    };
    const widest = -0.496;
    return [
      { paint: 'left', at: wall(widest + Math.PI / 3, widest + Math.PI) },
      { paint: 'right', at: wall(widest, widest + Math.PI / 3) },
      { paint: 'top', at: ring(T) },
    ];
  }
  if (kind === 'arch' || kind === 'door') {
    const leg = kind === 'door' ? 0.4 : 1;
    const crown = T - 1;
    const hole: [number, number][] =
      kind === 'door'
        ? [[leg, z], [leg, crown], [long - leg, crown], [long - leg, z]]
        : [[leg, z], ...Array.from({ length: 9 }, (_, i): [number, number] => [leg + ((long - 2 * leg) * i) / 8, z + (crown - z) * Math.sin((i / 8) * Math.PI) ** 0.5]), [long - leg, z]];
    return [...whole, onSide('inside', hole)];
  }
  if (kind === 'window' || kind === 'panel') {
    const inset: [number, number][] = [[0.24, z + 1], [0.24, T - 1], [long - 0.24, T - 1], [long - 0.24, z + 1]];
    return [...whole, onSide(kind === 'window' ? 'pane' : alongX ? 'right' : 'inside', kind === 'window' ? inset : [[0, z + 0.95], [0, z + 1.2], [long, z + 1.2], [long, z + 0.95]])];
  }
  if (kind === 'fence') {
    const paint: FacePaint = alongX ? 'left' : 'right';
    const bar = (a0: number, a1: number, u0: number, u1: number) => onSide(paint, [[a0, u0], [a0, u1], [a1, u1], [a1, u0]], 0.4);
    return [bar(0, long, z + 0.8, z + 1.25), bar(0, long, z + 2.1, z + 2.55), ...Array.from({ length: long }, (_, i) => bar(i + 0.36, i + 0.64, z, T))];
  }
  if (kind === 'wheel') {
    // One stud across is as long as 2.5 plates are high, so the circle is stretched by that to look round.
    const tyre = (r: number, deep: number, paint: FacePaint): Face => onSide(paint, circle(22, (c, s): P3 => [long / 2 + c * r, z + 1.3 + s * r * 2.5, 0]).map(([a, up]) => [a, up]), deep);
    return [tyre(0.52, 0.8, 'tyre'), tyre(0.52, 0.5, 'tyre'), tyre(0.52, 0.12, 'tyre'), tyre(0.26, 0.1, 'top'), ...box(x, y, T - 1, X, Y, T)];
  }
  return whole;
}
