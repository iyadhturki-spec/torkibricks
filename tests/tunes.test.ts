import { notesAt, TUNE_NAMES, tuneFor, TUNES } from '@/game/tunes';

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

  it('every step has a chord note, the first step of a chord also a bass note and usually the melody', () => {
    const first = notesAt(TUNES.map, 0);
    expect(first).toHaveLength(3);
    expect(first[1].freq).toBeCloseTo(130.81, 1);
    expect(notesAt(TUNES.map, 1)).toHaveLength(1);
    // The tune goes round: step 64 is step 0 again.
    expect(notesAt(TUNES.map, 64)).toEqual(first);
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
