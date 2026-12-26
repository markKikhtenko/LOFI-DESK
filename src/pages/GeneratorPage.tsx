import { AudioLines, Check, Dices, Disc3, Drum, Guitar, Moon, Pause, Piano, Play, RotateCcw, Sunrise, Sunset, Timer } from 'lucide-react';
import { defaultMix, mixLabel, moods, type Mood } from '../audio/lofi';
import { AudioSpectrum } from '../components/AudioSpectrum';
import { LakeScene } from '../components/LakeScene';
import { PageHeader } from '../components/PageHeader';
import { useAppStore } from '../stores/useAppStore';

const moodIcons = { moon: Moon, dusk: Sunset, dawn: Sunrise };
const channels = [
  ['keys', 'Клавиши', Piano],
  ['bass', 'Бас', Guitar],
  ['drums', 'Ударные', Drum],
  ['vinyl', 'Шум винила', Disc3],
] as const;

function Slider({ icon: Icon, label, value, min = 0, onChange }: {
  icon: typeof Timer;
  label: string;
  value: number;
  min?: number;
  onChange: (value: number) => void;
}) {
  const display = min ? `${value} BPM` : `${value}%`;
  return (
    <label className="mix-slider">
      <Icon size={16} /><span>{label}</span>
      <input type="range" min={min} max={100} value={value} aria-label={label} aria-valuetext={display}
        style={{ '--range-progress': `${(value - min) / (100 - min) * 100}%` } as React.CSSProperties}
        onChange={event => onChange(Number(event.target.value))} />
      <span>{display}</span>
    </label>
  );
}

export function GeneratorPage() {
  const { generator, configureGenerator, playGenerator, current, isPlaying, setPlaying, skip } = useAppStore();
  const { mood, bpm, mix, levels } = generator;
  const selected = current?.kind === 'generator';
  const playing = selected && isPlaying;
  const nextMix = () => {
    if (!selected) playGenerator();
    skip(1);
  };
  return (
    <div className="page generator-page">
      <PageHeader eyebrow="Студия" title="Генератор лоуфай"
        description="Выберите настроение и настройте звук. Музыка создаётся на вашем устройстве и играет без интернета." />
      <section className={`mix-cover mood-${mood}`}>
        <LakeScene />
        <div className="mix-content">
          <div className="mix-caption">
            {playing ? <AudioSpectrum /> : <AudioLines size={17} />}
            {mixLabel(mix)} <span>·</span> {bpm} BPM
          </div>
          <h2>{moods[mood].title}</h2>
          <div className="mix-actions">
            <button className="primary-button" onClick={() => selected ? setPlaying(!playing) : playGenerator()}>
              {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
              {playing ? 'Пауза' : selected ? 'Продолжить' : 'Включить'}
            </button>
            <button className="secondary-button" onClick={nextMix}><Dices size={16} />Новый микс</button>
          </div>
        </div>
      </section>
      <div className="mix-controls">
        <section>
          <h2>Настроение</h2>
          <div className="mood-options">
            {(Object.keys(moods) as Mood[]).map(id => {
              const Icon = moodIcons[id];
              return (
                <button key={id} className={`mood-${id}`} aria-pressed={mood === id}
                  onClick={() => configureGenerator({ mood: id, bpm: moods[id].bpm })}>
                  <Icon size={20} />
                  <span>{moods[id].title}<small>{moods[id].description}</small></span>
                  {mood === id && <Check size={16} />}
                </button>
              );
            })}
          </div>
        </section>
        <section>
          <div className="mixer-heading">
            <h2>Микшер</h2>
            <button className="text-button" onClick={() => configureGenerator({ bpm: moods[mood].bpm, levels: defaultMix })}>
              <RotateCcw size={13} />Сбросить
            </button>
          </div>
          <Slider icon={Timer} label="Темп" value={bpm} min={55} onChange={value => configureGenerator({ bpm: value })} />
          {channels.map(([id, label, icon]) => (
            <Slider key={id} icon={icon} label={label} value={levels[id]}
              onChange={value => configureGenerator({ levels: { ...levels, [id]: value } })} />
          ))}
        </section>
      </div>
    </div>
  );
}
