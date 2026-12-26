import { describe, expect, it } from 'vitest';
import { createScore, type Mood } from '../src/audio/lofi';
import { useAppStore } from '../src/stores/useAppStore';

function phrase(mood: Mood, mix: number) {
  const score = createScore(mood, mix);
  return Array.from({ length: 128 }, (_, step) => score(step));
}

describe('lofi generator', () => {
  it('recalls a mix and varies the melody over time', () => {
    const notes = phrase('moon', 1234);
    expect(notes).toEqual(phrase('moon', 1234));
    const melody = notes.map(note => note.lead);
    expect(melody.slice(0, 64)).not.toEqual(melody.slice(64));
    expect(melody).not.toEqual(phrase('moon', 1235).map(note => note.lead));
  });

  it.each(['moon', 'dusk', 'dawn'] as const)('plays harmony, bass and rhythm in %s', mood => {
    const notes = phrase(mood, 57);
    expect(notes[0]?.keys).toHaveLength(4);
    expect(notes[0]?.bass).toBeGreaterThan(0);
    expect(notes[0]?.kick).toBe(true);
    expect(notes[2]?.snare).toBe(true);
    expect(notes.some(note => note.hat > 0)).toBe(true);
  });

  it('switches mixes without advancing the library queue and restores settings paused', async () => {
    const state = useAppStore.getState();
    state.playTrack('file', ['file', 'other']);
    state.configureGenerator({ mood: 'dusk', mix: 9999, bpm: 80 });
    state.playGenerator();
    expect(useAppStore.getState()).toMatchObject({
      current: { kind: 'generator' }, isPlaying: true, isBuffering: false, playbackError: null,
    });
    state.skip(1);
    expect(useAppStore.getState().generator.mix).toBe(1);
    state.skip(-1);
    await useAppStore.persist.rehydrate();
    expect(useAppStore.getState()).toMatchObject({
      generator: { mood: 'dusk', mix: 9999, bpm: 80 }, current: { kind: 'generator' },
      isPlaying: false, queue: ['file', 'other'],
    });
    state.stop();
    expect(useAppStore.getState().current).toBeNull();
  });
});
