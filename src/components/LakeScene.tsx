import { memo } from 'react';

// Keep the shoreline and stars in place while the palette changes with the music.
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
        <path id="pine" d="M0 -100L-6 -73 -3 -75 -11 -55 -6 -58 -15 -35 -9 -38 -19 -12 -2 -17 -2 0 2 0 2 -17 19 -12 9 -38 15 -35 6 -58 11 -55 3 -75 6 -73Z" />
      </defs>
      <rect width="1000" height="180" fill="url(#sky)" />
      <g fill="#fff" opacity="var(--stars)">
        {Array.from({ length: 145 }, (_, i) => (
          <circle key={i} cx={350 + scatter(i) * 650} cy={scatter(i + 302) * 130} r={0.3 + scatter(i + 702) ** 4} />
        ))}
        <path d="M526 46l1 5 5 1-5 1-1 5-1-5-5-1 5-1zM844 21l1 4 4 1-4 1-1 4-1-4-4-1 4-1z" />
      </g>
      <circle cx="727" cy="90" r="152" fill="url(#halo)" />
      <circle cx="727" cy="90" r="43" fill="var(--sun)" />
      <path d="M571 92l53-5 26 1 36-4 21 3-46 5zM746 108l65-6 28 1 63-4-86 11zM391 70l92-7 32 4-84 6z" fill="var(--horizon)" opacity=".55" />
      <path d="M0 180L409 87 504 128 600 81 616 90 627 89 710 142 757 114 780 117 863 62 1000 141V181H0Z" fill="var(--ridge)" />
      <path d="M533 114l67-33 16 9 11-1 48 32-43-19-9 2-22-12-9 12-10-2zM800 104l63-42 61 35-41-12-13 3-9-13-24 23 3-10z" fill="var(--horizon)" opacity=".4" />
      <path d="M0 180V61L410 90 513 126 563 119 645 144 706 156 791 135 844 102 878 112 1000 57V181Z" fill="var(--hill)" />
      <rect y="178" width="1000" height="82" fill="url(#water)" />
      <ellipse cx="727" cy="178" rx="125" ry="101" fill="url(#halo)" opacity=".75" />
      <g stroke="var(--sun)" strokeLinecap="round">
        {Array.from({ length: 110 }, (_, i) => {
          const x = 727 + (scatter(i) - 0.5) * (i % 3 ? 90 : 520);
          return <path key={i} d={`M${x} ${180 + scatter(i + 100) * 80}h${scatter(i + 150) * 34 - 17}`} opacity={0.12 + scatter(i + 200) * 0.54} />;
        })}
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
    </svg>
  );
});
