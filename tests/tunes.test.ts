import { notesAt, partAt, PARTS, partSteps, songSteps, TUNE_NAMES, tuneFor, TUNES } from '@/game/tunes';

describe('background tunes', () => {
  it('there is one for each part of the game, and they are all different', () => {
    expect(TUNE_NAMES).toEqual(['map', 'play', 'story', 'mission', 'world', 'rain']);
    expect(new Set(TUNE_NAMES.map((n) => JSON.stringify(TUNES[n].melody))).size).toBe(6);
  });

  it.each(TUNE_NAMES)('%s has a melody for every step, in the key of its chords', (name) => {
    const tune = TUNES[name];
    expect(tune.melody).toHaveLength(tune.chords.length * tune.shape.length);
    const key = new Set(tune.chords.flat().map((m) => m % 12));
    for (const m of tune.melody) if (m) expect(key.has(m % 12)).toBe(true);
  });

  it('the first part is the tune itself: a chord note on every step, the bass and the melody on the first', () => {
    const first = notesAt(TUNES.map, 0);
    expect(first).toHaveLength(3);
    expect(first[1].freq).toBeCloseTo(130.81, 1);
    expect(notesAt(TUNES.map, 1)).toHaveLength(1);
  });

  it.each(TUNE_NAMES)('%s is a song of six different parts, a minute and a half or more before it comes round', (name) => {
    const tune = TUNES[name];
    const part = partSteps(tune);
    expect(songSteps(tune)).toBe(part * 6);
    expect(songSteps(tune) * tune.beat).toBeGreaterThan(90);
    expect(PARTS.map((_, k) => partAt(tune, k * part))).toEqual(PARTS);
    // No two parts sound the same.
    const heard = PARTS.map((_, k) => JSON.stringify(Array.from({ length: part }, (_x, s) => notesAt(tune, k * part + s))));
    expect(new Set(heard).size).toBe(6);
    // Round again: the song starts over.
    expect(notesAt(tune, songSteps(tune))).toEqual(notesAt(tune, 0));
    expect(notesAt(tune, -1)).toEqual(notesAt(tune, songSteps(tune) - 1));
  });

  it.each(TUNE_NAMES)('%s: every note of every part is in the key of its chords, and never silent for a whole chord', (name) => {
    const tune = TUNES[name];
    const key = new Set(tune.chords.flat().map((m) => m % 12));
    const midi = (freq: number) => Math.round(69 + 12 * Math.log2(freq / 440));
    for (let s = 0; s < songSteps(tune); s++) {
      for (const n of notesAt(tune, s)) {
        if (n.length < 0.05) continue; // the tick
        expect(key.has(((midi(n.freq) % 12) + 12) % 12)).toBe(true);
        expect(n.gain).toBeLessThanOrEqual(0.6);
      }
    }
    for (let c = 0; c < songSteps(tune) / tune.shape.length; c++) {
      const notes = Array.from({ length: tune.shape.length }, (_x, i) => notesAt(tune, c * tune.shape.length + i)).flat();
      expect(notes.length).toBeGreaterThan(2);
    }
  });

  it('screens get their own tune', () => {
    expect(tuneFor('/')).toBe('map');
    expect(tuneFor('/skills')).toBe('map');
    expect(tuneFor('/play/space-1')).toBe('play');
    expect(tuneFor('/story/river')).toBe('story');
    expect(tuneFor('/mission/road')).toBe('mission');
    expect(tuneFor('/quest/tower')).toBe('world');
    expect(tuneFor('/world/lake')).toBe('world');
    expect(tuneFor('/pictures')).toBe('rain');
  });
});
