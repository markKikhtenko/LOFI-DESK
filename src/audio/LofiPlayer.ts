import { approachEnergy, createScore, dayEnergy, mixTempo, moods, type LofiSettings } from './lofi';

function noiseBuffer(ctx: AudioContext, seconds: number, vinyl = false) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let crackle = 0;
  for (let i = 0; i < data.length; i++) {
    if (vinyl && Math.random() < 7 / ctx.sampleRate) crackle = Math.random() * 0.65;
    data[i] = (Math.random() * 2 - 1) * (vinyl ? 0.028 + crackle : 1);
    crackle *= 0.96;
  }
  return buffer;
}

// A separate clock lets pause freeze scheduled notes and their delay tails together.
export class LofiPlayer {
  private ctx = new AudioContext();
  readonly analyser = this.ctx.createAnalyser();
  private master = this.ctx.createGain();
  private delay = this.ctx.createDelay();
  private channels = {
    keys: this.ctx.createGain(), bass: this.ctx.createGain(),
    drums: this.ctx.createGain(), vinyl: this.ctx.createGain(),
  };
  private noise = noiseBuffer(this.ctx, 1);
  private piano = this.ctx.createPeriodicWave([0, 0, 0, 0, 0, 0], [0, 1, 0.32, 0.13, 0.05, 0.02]);
  private score: ReturnType<typeof createScore>;
  private timer?: number;
  private step = 0;
  private nextTime = 0;
  private energy: number;
  private tempo: number;
  private settings: LofiSettings;

  get adaptiveBpm() {
    return this.settings.mood === 'adaptive' && this.ctx.state === 'running'
      ? Math.round(this.tempo * 10) / 10 : null;
  }

  constructor(settings: LofiSettings) {
    this.settings = settings;
    this.energy = settings.mood === 'adaptive' ? dayEnergy(new Date()) : 0;
    this.tempo = mixTempo(settings.bpm, this.energy);
    this.score = createScore(settings.mood, settings.mix);
    const ctx = this.ctx;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 3;
    this.analyser.fftSize = 128;
    this.analyser.maxDecibels = -18;
    compressor.connect(this.analyser).connect(this.master).connect(ctx.destination);
    this.master.gain.value = 0;
    for (const channel of Object.values(this.channels)) channel.connect(compressor);

    this.delay.delayTime.value = 45 / this.tempo;
    const echo = ctx.createGain();
    echo.gain.value = 0.19;
    this.channels.keys.connect(this.delay).connect(echo).connect(compressor);
    echo.connect(this.delay);

    const vinyl = ctx.createBufferSource();
    vinyl.buffer = noiseBuffer(ctx, 7, true);
    vinyl.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = 2700;
    vinyl.connect(filter).connect(this.channels.vinyl);
    vinyl.start();
  }

  configure(settings: LofiSettings, volume: number) {
    this.settings = settings;
    this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.012);
    for (const name of Object.keys(this.channels) as (keyof typeof this.channels)[]) {
      this.channels[name].gain.setTargetAtTime(settings.levels[name] / 100, this.ctx.currentTime, 0.012);
    }
  }

  async setPlaying(playing: boolean) {
    window.clearInterval(this.timer);
    if (!playing) return this.ctx.suspend();
    this.schedule();
    this.timer = window.setInterval(() => this.schedule(), 100);
    await this.ctx.resume();
  }

  dispose() {
    window.clearInterval(this.timer);
    this.master.disconnect();
    void this.ctx.close();
  }

  private schedule() {
    const { mood, bpm } = this.settings;
    const now = this.ctx.currentTime;
    // Keep audio scheduled across background timer throttling, skip missed wall time after sleep.
    if (this.nextTime < now) this.nextTime = now + 0.02;
    while (this.nextTime < now + 1.25) {
      const step = this.step++;
      const time = this.nextTime;
      this.energy = approachEnergy(this.energy, mood === 'adaptive' ? dayEnergy(new Date()) : 0);
      const tempo = mixTempo(bpm, this.energy);
      if (tempo !== this.tempo) {
        this.tempo = tempo;
        this.delay.delayTime.setTargetAtTime(45 / tempo, time, 0.3);
      }
      const eighth = 30 / tempo;
      const warmth = Math.max(0, -this.energy);
      const sustain = eighth * (1 + warmth * 0.18);
      const beat = 1 + this.energy * 0.1 - warmth * 0.2;
      const note = this.score(step);
      const downbeat = step % 8 === 0;
      const level = note.velocity * (downbeat ? 1 : 0.72);
      note.keys.forEach((pitch, i) => {
        this.tone(time + i * 0.012, pitch, (downbeat ? 7 : 2) * sustain, level * 0.092, 'keys', i * 0.23 - 0.35);
      });
      if (note.lead) this.tone(time + 0.028, note.lead, sustain * 3, 0.09 * note.velocity * (1 + 0.15 * this.energy), 'keys', 0.22);
      if (note.bass) this.tone(time, note.bass, eighth * (downbeat ? 4 : 2), 0.26 * level, 'bass');
      if (note.kick) this.tone(time, 36, 0.32, 0.54 * note.velocity * beat, 'drums');
      if (note.snare) {
        this.tone(time + 0.02, 54, 0.14, 0.13 * beat, 'drums');
        this.percussion(time + 0.02, 1750 - 400 * warmth, 0.18, 0.32 * note.velocity * beat);
      }
      if (note.hat) this.percussion(time, 7300 - 1800 * warmth, 0.075, 0.105 * note.hat * beat * (1 - 0.4 * warmth));
      this.nextTime += eighth * (1 + (step % 2 ? -1 : 1) * moods[mood].swing);
    }
  }

  private tone(time: number, pitch: number, length: number, level: number, channel: 'keys' | 'bass' | 'drums', pan = 0) {
    const osc = this.ctx.createOscillator();
    const frequency = 440 * 2 ** ((pitch - 69) / 12);
    osc.frequency.value = frequency;
    if (channel === 'keys') {
      osc.setPeriodicWave(this.piano);
      osc.detune.setValueAtTime(3, time);
      osc.detune.linearRampToValueAtTime(-4, time + length);
    } else if (channel === 'drums') {
      osc.frequency.setValueAtTime(frequency * 2.8, time);
      osc.frequency.exponentialRampToValueAtTime(frequency * 0.78, time + 0.065);
    } else {
      osc.type = 'triangle';
    }
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = pan;
    osc.connect(panner).connect(this.envelope(time, length, level, channel));
    osc.start(time);
    osc.stop(time + length);
  }

  private percussion(time: number, frequency: number, length: number, level: number) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    source.connect(filter).connect(this.envelope(time, length, level, 'drums'));
    source.start(time, Math.random() * 0.7, length);
  }

  private envelope(time: number, length: number, level: number, channel: 'keys' | 'bass' | 'drums') {
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(level, time + (channel === 'drums' ? 0.002 : 0.016));
    gain.gain.exponentialRampToValueAtTime(level * (channel === 'drums' ? 0.001 : 0.06), time + length * 0.92);
    gain.gain.linearRampToValueAtTime(0, time + length);
    gain.connect(this.channels[channel]);
    return gain;
  }
}
