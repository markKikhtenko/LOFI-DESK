import { memo } from 'react';
import '../styles/lake.css';

// Stable positions keep the scene continuous across mixer and clock updates.
function scatter(index: number) {
  const value = Math.sin(index * 127.1) * 43758.5453;
  return value - Math.floor(value);
}

function forest(x: number, y: number, width: number, slope: number, height: number) {
  return Array.from({ length: 85 }, (_, i) => {
    const t = i / 84;
    const size = height * (0.25 + scatter(i) * 0.8) * (0.3 + t);
    return <use key={i} href="#pine" transform={`translate(${x + t * width} ${y + slope * t}) scale(${size / 100})`} />;
  });
}

function Flock() {
  return (
    <g className="lake-flock" fill="#222438">
      {[[0, 0, 1], [-19, -8, 0.79], [-29, 6, 0.9], [-47, 10, 0.68]].map(([x, y, scale], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${scale})`}
          style={{ '--beat': `${2.6 + i * 0.18}s`, '--offset': `${-i * 0.67}s` } as React.CSSProperties}>
          <path d="M-3 1 Q0 -1 3 0 L4 1 L0 2Z" />
          <path className="lake-wing-left" d="M1 1 Q-2 -5 -9 -4 Q-3 -3 -1 1.5Z" />
          <path className="lake-wing-right" d="M-1 1 Q2 -5 9 -4 Q3 -3 1 1.5Z" />
        </g>
      ))}
    </g>
  );
}

function Reflections() {
  return (
    <g stroke="var(--sun)" strokeLinecap="round" fill="none">
      {Array.from({ length: 8 }, (_, band) => (
        <g className="lake-glints" key={band} style={{
          animationDelay: `${-band * 1.7}s`,
          animationDuration: `${3.5 + scatter(band) * 2.5}s`,
        }}>
          {Array.from({ length: 14 }, (_, j) => {
            const i = band * 14 + j;
            const x = 727 + (scatter(i) - 0.5) * (i % 3 ? 90 : 520);
            return <path key={i} d={`M${x} ${181 + band * 10 + scatter(i + 120) * 8}h${scatter(i + 240) * 34 - 17}`} opacity={0.2 + scatter(i + 360) * 0.55} />;
          })}
        </g>
      ))}
      {[[664, 211], [779, 196], [746, 229]].map(([cx, cy], i) => (
        <ellipse key={i} className="lake-ring" cx={cx} cy={cy} rx="24" ry="3" vectorEffect="non-scaling-stroke"
          style={{ animationDelay: `${-i * 3.2}s` }} />
      ))}
    </g>
  );
}

export const LakeScene = memo(function LakeScene() {
  return (
    <svg className="lake" viewBox="0 0 1000 260" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="var(--zenith)" />
          <stop offset=".58" stopColor="var(--sky)" />
          <stop offset="1" stopColor="var(--horizon)" />
        </linearGradient>
        <linearGradient id="water" x2="0" y2="1">
          <stop stopColor="var(--sky)" />
          <stop offset="1" stopColor="#111328" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stopColor="var(--sun)" stopOpacity=".68" />
          <stop offset="1" stopColor="var(--horizon)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="meteor-tail">
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="lunar-shadow" maskUnits="userSpaceOnUse" x="680" y="44" width="94" height="92">
          <rect x="680" y="44" width="94" height="92" fill="white" />
          <circle cx="744" cy="76" r="41" fill="black" opacity="var(--night, 0)" />
        </mask>
        <radialGradient id="firefly">
          <stop stopColor="#fff7a4" />
          <stop offset=".18" stopColor="#fff7a4" />
          <stop offset=".28" stopColor="#ffe187" stopOpacity=".4" />
          <stop offset="1" stopColor="#ffe187" stopOpacity="0" />
        </radialGradient>
        <path id="pine" d="M0 -100L-6 -73 -3 -75 -11 -55 -6 -58 -15 -35 -9 -38 -19 -12 -2 -17 -2 0 2 0 2 -17 19 -12 9 -38 15 -35 6 -58 11 -55 3 -75 6 -73Z" />
      </defs>
      <rect width="1000" height="180" fill="url(#sky)" />
      <g fill="#fff" opacity="var(--stars)">
        {Array.from({ length: 5 }, (_, group) => (
          <g key={group} className="lake-stars" style={{ animationDelay: `${-group * 1.13}s` }}>
            {Array.from({ length: 29 }, (_, j) => {
              const i = group * 29 + j;
              return <circle key={i} cx={350 + scatter(i) * 650} cy={scatter(i + 302) * 130} r={0.3 + scatter(i + 702) ** 4} />;
            })}
          </g>
        ))}
        <path d="M526 46l1 5 5 1-5 1-1 5-1-5-5-1 5-1zM844 21l1 4 4 1-4 1-1 4-1-4-4-1 4-1z" />
        <path className="lake-meteor" d="M700 18l77 -26" stroke="url(#meteor-tail)" strokeWidth="1.5" />
      </g>
      <g className="lake-orb">
        <circle className="lake-halo" cx="727" cy="90" r="152" fill="url(#halo)" />
        <circle cx="727" cy="90" r="43" fill="var(--sun)" mask="url(#lunar-shadow)" />
      </g>
      <g className="lake-clouds" fill="var(--horizon)">
        <path className="lake-cloud" d="M571 92l53-5 26 1 36-4 21 3-46 5zM391 70l92-7 32 4-84 6z" opacity=".55" />
        <path className="lake-cloud lake-cloud-near" d="M746 108l65-6 28 1 63-4-86 11zM450 103l62 -5 55 4z" opacity=".48" />
        <path className="lake-cloud lake-cloud-high" d="M774 54l52-6 21 2 38-2 23 5z" opacity=".25" />
      </g>
      <path d="M0 180L409 87 504 128 600 81 616 90 627 89 710 142 757 114 780 117 863 62 1000 141V181H0Z" fill="var(--ridge)" />
      <path d="M533 114l67-33 16 9 11-1 48 32-43-19-9 2-22-12-9 12-10-2zM800 104l63-42 61 35-41-12-13 3-9-13-24 23 3-10z" fill="var(--horizon)" opacity=".4" />
      <path d="M0 180V61L410 90 513 126 563 119 645 144 706 156 791 135 844 102 878 112 1000 57V181Z" fill="var(--hill)" />
      <Flock />
      <rect y="178" width="1000" height="82" fill="url(#water)" />
      <g className="lake-reflection">
        <ellipse cx="727" cy="178" rx="125" ry="101" fill="url(#halo)" opacity=".75" />
        <Reflections />
      </g>
      <g fill="#1c1c39">
        {forest(667, 177, -290, -64, 40)}
        {forest(774, 177, 235, -65, 57)}
        <path d="M0 78L377 105 676 176 636 181H0ZM770 178L1000 100V186L835 181Z" />
      </g>
      <g fill="#101224">
        {forest(547, 211, -270, -48, 132)}
        {forest(868, 214, 143, -46, 134)}
        <path d="M0 142L444 179 579 214 642 227 476 239 524 260H0ZM1000 148L911 195 807 220 925 231 871 242 792 260H1000Z" />
        <use href="#pine" transform="translate(957 198) scale(2)" />
        <use href="#pine" transform="translate(918 208) scale(1.46)" />
        <use href="#pine" transform="translate(483 207) scale(1.4)" />
      </g>
      <g fill="url(#firefly)" opacity="var(--night, 0)">
        {Array.from({ length: 10 }, (_, i) => (
          <circle key={i} className="lake-firefly" cx={(i % 2 ? 494 : 850) + scatter(i + 10) * 97}
            cy={133 + scatter(i) * 92} r={4 + scatter(i + 25) * 3}
            style={{ animationDelay: `${-i * 2.8}s`, animationDuration: `${6 + scatter(i + 41) * 5}s` }} />
        ))}
      </g>
    </svg>
  );
});
