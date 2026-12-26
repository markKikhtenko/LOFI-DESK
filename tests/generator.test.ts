import { describe, expect, it } from 'vitest';
import { approachEnergy, createScore, dayEnergy, defaultMix, mixTempo, type Mood } from '../src/audio/lofi';
import { playingGenerator, useAppStore } from '../src/stores/useAppStore';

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

  it.each(['moon', 'dusk', 'dawn', 'adaptive'] as const)('plays harmony, bass and rhythm in %s', mood => {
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

describe('adaptive generator', () => {
  const tempoAt = (hour: number, minute = 0) => mixTempo(76, dayEnergy(new Date(2026, 0, 1, hour, minute)));

  it('gradually speeds up in the morning and relaxes in the evening', () => {
    expect(tempoAt(1)).toBe(70);
    expect(tempoAt(7)).toBeCloseTo(76);
    expect(tempoAt(10)).toBeGreaterThan(tempoAt(7));
    expect(tempoAt(13)).toBe(82);
    expect(tempoAt(19)).toBeCloseTo(76);
    expect(tempoAt(22)).toBeLessThan(tempoAt(19));
    expect(mixTempo(55, -1)).toBe(55);
    expect(mixTempo(100, 1)).toBe(100);
  });

  it('keeps the tempo continuous every second including period boundaries and midnight', () => {
    const time = new Date(2026, 0, 1);
    let previous = tempoAt(0);
    let largestChange = 0;
    for (let second = 1; second <= 86400; second++) {
      time.setSeconds(time.getSeconds() + 1);
      const current = mixTempo(76, dayEnergy(time));
      largestChange = Math.max(largestChange, Math.abs(current - previous));
      previous = current;
    }
    expect(largestChange).toBeLessThan(0.006);
    expect(previous).toBe(tempoAt(0));
  });

  it('adds subtle movement even around the daytime and overnight peaks', () => {
    for (const hour of [1, 13]) {
      const values = Array.from({ length: 15 }, (_, i) => tempoAt(hour, i));
      const range = Math.max(...values) - Math.min(...values);
      expect(range).toBeGreaterThan(0.5);
      expect(range).toBeLessThan(1);
      expect(Math.min(...values)).toBeGreaterThanOrEqual(70);
      expect(Math.max(...values)).toBeLessThanOrEqual(82);
    }
  });

  it('eases a clock jump over multiple bars without overshooting', () => {
    let energy = 1;
    for (let step = 0; step < 64; step++) {
      const next = approachEnergy(energy, -1);
      expect(next).toBeLessThanOrEqual(energy);
      expect(mixTempo(76, energy) - mixTempo(76, next)).toBeLessThan(0.22);
      energy = next;
    }
    expect(energy).toBe(-1);
    expect(approachEnergy(energy, 1)).toBeCloseTo(-0.965);
  });

  it('keeps playback and mixer settings independent of the visible tab', async () => {
    const state = useAppStore.getState();
    state.setGeneratorTab('lofi');
    state.configureGenerator({ mood: 'dawn', bpm: 85, mix: 100 });
    state.playGenerator();
    state.setGeneratorTab('adaptive');
    state.configureGenerator({ bpm: 74, mix: 300, levels: { ...defaultMix, drums: 0 } });
    expect(playingGenerator(useAppStore.getState())).toMatchObject({ mood: 'dawn', bpm: 85, mix: 100 });
    state.playGenerator();
    state.setGeneratorTab('lofi');
    state.skip(1);
    await useAppStore.persist.rehydrate();
    expect(playingGenerator(useAppStore.getState())).toMatchObject({
      mood: 'adaptive', bpm: 74, mix: 301, levels: { drums: 0 },
    });
    expect(useAppStore.getState()).toMatchObject({
      generatorTab: 'lofi', generator: { mood: 'dawn', bpm: 85, mix: 100, levels: defaultMix }, isPlaying: false,
    });
    state.stop();
  });
});
