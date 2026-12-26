import { AudioLines, Check, Dices, Disc3, Drum, Guitar, Moon, Pause, Piano, Play, RotateCcw, SlidersHorizontal, Sun, SunMoon, Sunrise, Sunset, Timer } from 'lucide-react';
import { defaultMix, mixLabel, moods } from '../audio/lofi';
import { AudioSpectrum } from '../components/AudioSpectrum';
import { LakeScene } from '../components/LakeScene';
import { PageHeader } from '../components/PageHeader';
import { useMixClock } from '../hooks/useMixClock';
import { useAppStore } from '../stores/useAppStore';
import { lakeLight } from '../utils/lakeLight';

const moodIcons = { moon: Moon, dusk: Sunset, dawn: Sunrise };
const periods = [
  ['Утро', '06:00 – 12:00', Sunrise],
  ['День', '12:00 – 17:00', Sun],
  ['Вечер', '17:00 – 23:00', Sunset],
  ['Ночь', '23:00 – 06:00', Moon],
] as const;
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
  const state = useAppStore();
  const { generatorTab, setGeneratorTab, configureGenerator, playGenerator, current, isPlaying, setPlaying, skip } = state;
  const adaptive = generatorTab === 'adaptive';
  const generator = adaptive ? state.adaptiveGenerator : state.generator;
  const { mood, bpm, mix, levels } = generator;
  const clock = useMixClock(generator);
  const selected = current?.kind === 'generator' && current.id === generatorTab;
  const playing = selected && isPlaying;
  const nextMix = () => {
    if (!selected) playGenerator();
    skip(1);
  };
  return (
    <div className="page generator-page">
      <PageHeader eyebrow="Студия" title="Генератор лоуфай" actions={
        <div className="generator-tabs" role="tablist" aria-label="Режим генератора"
          onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const next = event.key === 'Home' ? false : event.key === 'End' ? true : !adaptive;
            event.currentTarget.querySelectorAll('button')[Number(next)]?.focus();
            setGeneratorTab(next ? 'adaptive' : 'lofi');
          }}>
          <button id="tab-lofi" role="tab" aria-selected={!adaptive} aria-controls="generator-panel"
            tabIndex={adaptive ? -1 : 0} onClick={() => setGeneratorTab('lofi')}>
            <SlidersHorizontal size={16} />Настроения
          </button>
          <button id="tab-adaptive" role="tab" aria-selected={adaptive} aria-controls="generator-panel"
            tabIndex={adaptive ? 0 : -1} onClick={() => setGeneratorTab('adaptive')}>
            <SunMoon size={17} />По времени суток
          </button>
        </div>
      } />
      <div id="generator-panel" role="tabpanel" aria-labelledby={`tab-${generatorTab}`}>
        <p className="page-description">{adaptive
          ? 'Утром ритм оживляется, к ночи бит становится мягче. Темп плавно меняется в пределах ±6 BPM.'
          : 'Выберите настроение и настройте звук. Музыка создаётся на вашем устройстве и играет без интернета.'}</p>
        <section className={`mix-cover mood-${mood}`} style={adaptive ? lakeLight(clock.localHour) as React.CSSProperties : undefined}>
          <LakeScene key={generatorTab} />
          <div className="mix-content">
            <div className="mix-caption">
              {playing ? <AudioSpectrum /> : <AudioLines size={17} />}
              {mixLabel(mix)} <span>·</span> {clock.bpm} BPM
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
          {adaptive ? <section>
            <div className="cycle-heading"><h2>Суточный цикл</h2><time title="Местное время">{clock.time}</time></div>
            <ol className="cycle-list">
              {periods.map(([name, range, Icon]) => (
                <li key={name} aria-current={clock.period === name ? 'time' : undefined}>
                  <Icon size={18} /><strong>{name}</strong><span>{range}</span>
                </li>
              ))}
            </ol>
          </section> : <section>
            <h2>Настроение</h2>
            <div className="mood-options">
              {(Object.keys(moodIcons) as (keyof typeof moodIcons)[]).map(id => {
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
          </section>}
          <section>
            <div className="mixer-heading">
              <h2>Микшер</h2>
              <button className="text-button" onClick={() => configureGenerator({ bpm: moods[mood].bpm, levels: defaultMix })}>
                <RotateCcw size={13} />Сбросить
              </button>
            </div>
            <Slider icon={Timer} label={adaptive ? 'Базовый темп' : 'Темп'} value={bpm} min={55} onChange={value => configureGenerator({ bpm: value })} />
            {channels.map(([id, label, icon]) => (
              <Slider key={id} icon={icon} label={label} value={levels[id]}
                onChange={value => configureGenerator({ levels: { ...levels, [id]: value } })} />
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
