import { COLS, drop, fall, landingRow, ROWS, slide, start, stepMs, turn, type Rain } from '@/game/rain';

const fill = (state: Rain, row: number, cols: number[]): Rain => {
  const grid = state.grid.map((r) => [...r]);
  cols.forEach((c, i) => (grid[row][c] = { color: 'red', brick: 1000 + row * 10 + i }));
  return { ...state, grid };
};

describe('Brick Rain', () => {
  it('starts with a brick at the top and keeps it inside the wall', () => {
    let s = start(1);
    expect(s.piece).not.toBeNull();
    expect(s.piece!.y).toBe(ROWS - 1);
    for (let i = 0; i < 20; i++) s = slide(s, -1);
    expect(s.piece!.x).toBe(0);
    for (let i = 0; i < 20; i++) s = slide(s, 1);
    expect(s.piece!.x + s.piece!.w).toBe(COLS);
  });

  it('drops a brick to the floor and brings the next one', () => {
    const s = start(2);
    expect(landingRow(s)).toBe(0);
    const after = drop(s);
    expect(after.grid[0].filter(Boolean).length).toBe(s.piece!.w);
    expect(after.piece!.id).toBe(s.piece!.id + 1);
  });

  it('locks a full layer, counts it and reports the sum', () => {
    let s = start(3);
    const w = s.piece!.w;
    // Fill the bottom layer except a gap exactly as wide as the falling brick, at the left.
    s = fill(s, 0, Array.from({ length: COLS - w }, (_, i) => i + w));
    for (let i = 0; i < COLS; i++) s = slide(s, -1);
    s = drop(s);
    expect(s.layers).toBe(1);
    expect(s.grid[0].every((c) => c === null)).toBe(true);
    expect(s.lastSum!.reduce((a, b) => a + b, 0)).toBe(COLS);
    expect(s.lastSum![0]).toBe(w);
  });

  it('turns a brick upright and back', () => {
    let s = start(4);
    while (s.piece!.w === 1) s = drop(s);
    const w = s.piece!.w;
    s = fall(fall(fall(fall(s))));
    const up = turn(s);
    expect([up.piece!.w, up.piece!.h]).toEqual([1, w]);
    const down = turn(up);
    expect([down.piece!.w, down.piece!.h]).toEqual([w, 1]);
  });

  it('ends when the wall reaches the top, and never before', () => {
    let s = start(5);
    let guard = 0;
    while (!s.over && guard++ < 500) s = drop(s);
    expect(s.over).toBe(true);
    expect(guard).toBeGreaterThan(5);
  });

  it('speeds up gently', () => {
    expect(stepMs(0)).toBeGreaterThan(stepMs(9));
    expect(stepMs(999)).toBeGreaterThanOrEqual(320);
  });
});
