/**
 * Share codes: a kept build or a proven mission written as a short code of letters and digits.
 * A code holds pieces only: places, sizes, colours, kinds. No name, no date, nothing about the
 * child. Loading a code rebuilds exactly what was written, piece for piece and in the same order.
 */
import type { Brick, PieceKind } from '@/domain/challenges';
import type { BrickColor } from '@/design/tokens';

import { collides } from './build3d';
import { BASES, FRIENDS, MAX_LIMIT, MAX_STARS, toMission, type Draft } from './editor';
import { MODEL_MAX, type Model } from './shelf';
import type { Spot } from './story';

/** Letters and digits that cannot be mistaken for each other (no 0/O, no 1/I). */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
/** The order is part of the code: only ever add to the end of these lists. */
const COLORS: BrickColor[] = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'white', 'black', 'brown', 'pink', 'lime', 'teal', 'sand', 'sky', 'mint', 'lavender', 'peach', 'grey', 'clear', 'clearBlue', 'clearRed', 'clearYellow', 'clearGreen', 'clearOrange'];
const KINDS: PieceKind[] = ['brick', 'plate', 'tile', 'slope', 'round', 'arch', 'panel', 'window', 'door', 'fence', 'wheel'];
export const CODE_COLORS = COLORS;
export const CODE_KINDS = KINDS;

class Bits {
  private list: number[] = [];
  private at = 0;
  constructor(from?: number[]) {
    if (from) this.list = from;
  }
  put(value: number, width: number) {
    for (let i = width - 1; i >= 0; i--) this.list.push((value >> i) & 1);
  }
  take(width: number): number {
    let v = 0;
    for (let i = 0; i < width; i++) v = (v << 1) | (this.list[this.at++] ?? 0);
    return v;
  }
  get left() {
    return this.list.length - this.at;
  }
  text(): string {
    const bits = [...this.list];
    while (bits.length % 5) bits.push(0);
    let out = '';
    for (let i = 0; i < bits.length; i += 5) out += ALPHABET[(bits[i] << 4) | (bits[i + 1] << 3) | (bits[i + 2] << 2) | (bits[i + 3] << 1) | bits[i + 4]];
    return out;
  }
  static of(text: string): Bits | null {
    const list: number[] = [];
    for (const ch of text) {
      const v = ALPHABET.indexOf(ch);
      if (v < 0) return null;
      for (let i = 4; i >= 0; i--) list.push((v >> i) & 1);
    }
    return new Bits(list);
  }
}

/** Two letters that change when any letter of the code changes or two swap places. */
function check(body: string): string {
  let a = 7;
  let b = 3;
  for (const ch of body) {
    a = (a * 31 + ALPHABET.indexOf(ch) + 1) % 1024;
    b = (b + a) % 1024;
  }
  const v = (a ^ (b << 3)) & 1023;
  return ALPHABET[v >> 5] + ALPHABET[v & 31];
}

/** Written in groups of four, easy to read aloud and to type. */
const grouped = (text: string) => text.replace(/(.{4})(?=.)/g, '$1-');
/** What was typed, tidied: capitals, no spaces or dashes, and the look-alikes put right. */
export const tidy = (typed: string) => typed.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, 'Q').replace(/[I1]/g, 'L').replace(/0/g, 'Q');

const sealed = (type: 'B' | 'M', bits: Bits) => {
  const body = type + bits.text();
  return grouped(body + check(body));
};
function opened(code: string, type: 'B' | 'M'): Bits | null {
  const text = tidy(code);
  if (text.length < 4 || text[0] !== type) return null;
  const body = text.slice(0, -2);
  if (check(body) !== text.slice(-2)) return null;
  return Bits.of(body.slice(1));
}

/** A build as a code. Null when it is empty, too big, or has a piece a code cannot hold. */
export function buildCode(model: Model): string | null {
  if (model.length === 0 || model.length > MODEL_MAX) return null;
  const bits = new Bits();
  bits.put(model.length, 7);
  for (const p of model) {
    const color = COLORS.indexOf(p.color);
    const kind = KINDS.indexOf(p.kind ?? 'brick');
    if (color < 0 || kind < 0 || p.x < 0 || p.y < 0 || p.z < 0 || p.x > 63 || p.y > 63 || p.z > 127 || p.w < 1 || p.d < 1 || p.w > 8 || p.d > 8) return null;
    bits.put(p.x, 6);
    bits.put(p.y, 6);
    bits.put(p.z, 7);
    bits.put(p.w - 1, 3);
    bits.put(p.d - 1, 3);
    bits.put(color, 5);
    bits.put(kind, 4);
    bits.put(p.face ?? 0, 2);
  }
  return sealed('B', bits);
}

/** The build a code holds, or null when the code is mistyped or does not describe a real build. */
export function readBuild(code: string): Model | null {
  const bits = opened(code, 'B');
  if (!bits) return null;
  const count = bits.take(7);
  if (count < 1 || count > MODEL_MAX || bits.left < count * 36) return null;
  const model: Model = [];
  const solid: Brick[] = [];
  for (let i = 0; i < count; i++) {
    const x = bits.take(6);
    const y = bits.take(6);
    const z = bits.take(7);
    const w = bits.take(3) + 1;
    const d = bits.take(3) + 1;
    const color = COLORS[bits.take(5)];
    const kind = KINDS[bits.take(4)];
    const face = bits.take(2) as 0 | 1 | 2 | 3;
    if (!color || !kind) return null;
    const piece = { x, y, z, w, d, color, ...(kind !== 'brick' ? { kind } : {}), ...(kind === 'slope' ? { face } : {}) };
    // Two pieces can never share the same space.
    if (collides(solid, piece)) return null;
    solid.push({ ...piece, id: `c${i}` });
    model.push(piece);
  }
  return model;
}

/** A mission as a code. */
export function missionCode(draft: Draft): string | null {
  if (!draft.from || !draft.home || !toMission(draft, 'code')) return null;
  const bits = new Bits();
  const spot = (s: Spot) => {
    bits.put(s.x, 4);
    bits.put(s.y, 4);
  };
  bits.put(BASES.indexOf(draft.base), 3);
  bits.put(FRIENDS.indexOf(draft.friend), 3);
  bits.put(Math.max(1, Math.min(MAX_LIMIT, draft.limit)), 3);
  spot(draft.from);
  spot(draft.home);
  bits.put(Math.min(MAX_STARS, draft.stars.length), 2);
  draft.stars.slice(0, MAX_STARS).forEach(spot);
  return sealed('M', bits);
}

/** The mission a code holds, or null. Whether it can be won is checked again by whoever loads it. */
export function readMission(code: string): Draft | null {
  const bits = opened(code, 'M');
  if (!bits || bits.left < 27) return null;
  const spot = (): Spot => ({ x: bits.take(4), y: bits.take(4) });
  const base = BASES[bits.take(3)];
  const friend = FRIENDS[bits.take(3)];
  const limit = bits.take(3);
  const from = spot();
  const home = spot();
  const count = bits.take(2);
  if (!base || !friend || limit < 1 || limit > MAX_LIMIT || bits.left < count * 8) return null;
  const stars = Array.from({ length: count }, spot);
  const draft: Draft = { base, friend, from, home, stars, limit };
  const all = [from, home, ...stars];
  // Everything on the table, on land, one to a stud.
  if (all.some((s) => s.x > 11 || s.y > 11) || new Set(all.map((s) => `${s.x},${s.y}`)).size !== all.length) return null;
  const mission = toMission(draft, 'code');
  if (!mission) return null;
  const wet = new Set(mission.water.map((s) => `${s.x},${s.y}`));
  return all.some((s) => wet.has(`${s.x},${s.y}`)) ? null : draft;
}

/** The grown-ups gate: a sum a young child cannot do yet. `n` picks the question. */
export function gateQuestion(n: number): { a: number; b: number; answer: number } {
  const a = 6 + (Math.abs(Math.floor(n)) % 4);
  const b = 4 + (Math.abs(Math.floor(n / 4)) % 6);
  return { a, b, answer: a * b };
}
