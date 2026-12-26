import { useSyncExternalStore } from 'react';
import { dayEnergy, mixLabel, mixTempo, type LofiSettings } from '../audio/lofi';
import { getAdaptiveBpm } from './useAudioEngine';

const listeners = new Set<() => void>();
let timer: number | undefined;
const tick = () => listeners.forEach(refresh => refresh());
function subscribe(refresh: () => void) {
  listeners.add(refresh);
  if (listeners.size === 1) {
    timer = window.setInterval(tick, 1000);
    window.addEventListener('focus', tick);
  }
  return () => {
    listeners.delete(refresh);
    if (!listeners.size) {
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
    }
  };
}

const idle = () => () => {};
// CSS interpolates between samples without pushing frame updates through React.
const clockSample = () => Math.floor(Date.now() / 5000) * 5000;
const stopped = () => 0;
const noTempo = () => null;

// Keep clock ticks out of the persisted store and the playback lifecycle.
export function useMixClock(generator: LofiSettings | null) {
  const adaptive = generator?.mood === 'adaptive';
  const timestamp = useSyncExternalStore(adaptive ? subscribe : idle, adaptive ? clockSample : stopped);
  const liveBpm = useSyncExternalStore(adaptive ? subscribe : idle, adaptive ? getAdaptiveBpm : noTempo);
  const date = new Date(timestamp);
  const energy = adaptive ? dayEnergy(date) : 0;
  const hour = date.getHours();
  const period = hour < 6 || hour >= 23 ? 'Ночь' : hour < 12 ? 'Утро' : hour < 17 ? 'День' : 'Вечер';
  const tempo = liveBpm ?? (generator ? mixTempo(generator.bpm, energy) : 0);
  const bpm = adaptive ? tempo.toFixed(1).replace('.', ',') : String(tempo);
  return {
    localHour: hour + date.getMinutes() / 60 + date.getSeconds() / 3600,
    bpm,
    period,
    subtitle: generator ? `${mixLabel(generator.mix)} · ${bpm} BPM${adaptive ? ' · ' + period : ''}` : '',
    time: adaptive ? date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '',
  };
}
