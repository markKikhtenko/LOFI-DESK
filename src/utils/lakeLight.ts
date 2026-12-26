// Use the computer's local clock. The light changes continuously between phases.
function ramp(hour: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (hour - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function lakeLight(localHour: number) {
  const hour = localHour % 24;
  const phase = (hour - 13) * Math.PI / 12;
  const sun = Math.cos(phase);
  const day = 0.7 * (ramp(hour, 5, 11) - ramp(hour, 15, 22)) + 0.15 * (1 + sun);
  const dawn = ramp(hour, 4, 6.5) - ramp(hour, 6.5, 11);
  const dusk = ramp(hour, 15.5, 19.5) - ramp(hour, 19.5, 22.5);
  const night = 1 - ramp(hour, 4, 6) + ramp(hour, 20, 22.5);
  // Two slow, overlapping cycles of cloud cover. Whole cycles per day keep midnight seamless.
  const haze = 0.5 + 0.3 * Math.sin(phase * 137) + 0.2 * Math.cos(phase * 319);
  return {
    '--light': `${day * 100}%`,
    '--dawn': `${dawn * 100}%`,
    '--dusk': `${dusk * 100}%`,
    '--stars': (1 - day) * (0.9 - 0.62 * (dawn + dusk)),
    '--night': night,
    '--orb-x': `${28 * Math.sin(phase)}px`,
    '--orb-offset': `${36 - (50 - 4 * night) * sun ** 2}px`,
    '--haze': haze,
  };
}
