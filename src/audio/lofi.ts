export const moods = {
  moon: { title: 'Лунное озеро', description: 'Мягкие клавиши и редкий бит', bpm: 68, swing: 0.06 },
  dusk: { title: 'Тёплый закат', description: 'Глубокий бас и свинг', bpm: 78, swing: 0.12 },
  dawn: { title: 'Раннее утро', description: 'Светлая мелодия и лёгкий ритм', bpm: 86, swing: 0.04 },
};

export type Mood = keyof typeof moods;
export const defaultMix = { keys: 78, bass: 62, drums: 64, vinyl: 24 };
export interface LofiSettings {
  mood: Mood;
  mix: number;
  bpm: number;
  levels: typeof defaultMix;
}

export function mixLabel(mix: number) {
  return `Микс ${String(mix).padStart(4, '0')}`;
}

// Bass root followed by a close voicing for the electric piano.
const chords = {
  am9: [45, 55, 59, 60, 64],
  dm9: [38, 53, 57, 60, 64],
  em7: [40, 55, 59, 62, 67],
  f9: [41, 57, 60, 64, 67],
  g6: [43, 55, 59, 62, 64],
  c9: [36, 55, 59, 62, 64],
};
const { am9, dm9, em7, f9, g6, c9 } = chords;
const progressions = {
  moon: [[am9, em7, f9, dm9], [dm9, em7, am9, am9], [am9, f9, dm9, em7]],
  dusk: [[dm9, g6, c9, am9], [f9, em7, dm9, g6], [f9, g6, em7, am9]],
  dawn: [[c9, f9, am9, g6], [f9, g6, c9, c9], [c9, em7, f9, g6]],
};

// The same mix number recalls the same harmony and sequence of variations.
export function createScore(mood: Mood, mix: number) {
  let seed = Math.imul(mix, 0x9e3779b1);
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)]!;
  const progression = pick(progressions[mood]);
  const shift = pick([-3, -2, 0, 2, 3, 5]);
  const syncopation = pick([3, 5, 6]);
  const motif = () => Array.from({ length: 16 }, (_, i) =>
    i === 3 || random() < (mood === 'moon' ? 0.15 : 0.28) ? pick([1, 2, 3, 4]) : 0);
  let melody = motif();
  return (step: number) => {
    const bar = Math.floor(step / 8);
    const beat = step % 8;
    if (step > 0 && step % 64 === 0) melody = motif();
    const chord = progression[bar % progression.length]!;
    const rest = bar % 8 === 7 && beat >= 4;
    const lead = melody[step % 16]!;
    const accent = beat === syncopation && (mood !== 'moon' || bar % 2 === 1);
    return {
      keys: beat === 0 || (accent && random() < 0.55) ? chord.slice(1).map(note => note + shift) : [],
      lead: lead && !rest ? chord[lead]! + shift + 12 : null,
      bass: beat === 0 || accent ? chord[0]! + shift + (accent && random() < 0.3 ? 7 : 0) : null,
      kick: beat === 0 || (!rest && (accent || (beat === 4 && random() < 0.55))),
      snare: !rest && (beat === 2 || beat === 6),
      hat: rest || (beat % 2 === 0 && mood === 'moon') ? 0 : (beat % 2 ? 0.8 : 0.42) + random() * 0.2,
      velocity: 0.8 + random() * 0.2,
    };
  };
}
