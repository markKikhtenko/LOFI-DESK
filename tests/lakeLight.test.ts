import { describe, expect, it } from 'vitest';
import { lakeLight } from '../src/utils/lakeLight';

describe('lake lighting by local hour', () => {
  it('distinguishes sunrise from sunset and raises the sun at midday', () => {
    const sunrise = lakeLight(6.5);
    const noon = lakeLight(13);
    const sunset = lakeLight(19.5);
    expect(sunrise['--dawn']).toBe('100%');
    expect(sunrise['--dusk']).toBe('0%');
    expect(sunset['--dusk']).toBe('100%');
    expect(sunset['--dawn']).toBe('0%');
    expect(noon['--stars']).toBe(0);
    for (const sky of [sunrise, sunset]) {
      expect(parseFloat(noon['--orb-offset'])).toBeLessThan(parseFloat(sky['--orb-offset']));
    }
  });

  it('keeps moving across the sky and varying the light at midday and overnight', () => {
    for (const hour of [1, 13]) {
      const start = lakeLight(hour);
      const later = lakeLight(hour + 0.25);
      expect(start['--light']).not.toBe(later['--light']);
      expect(start['--orb-x']).not.toBe(later['--orb-x']);
      expect(start['--orb-offset']).not.toBe(later['--orb-offset']);
      expect(start['--haze']).not.toBe(later['--haze']);
    }
  });

  it('keeps moonlight through midnight and interpolates between clock samples', () => {
    expect(lakeLight(23)['--night']).toBe(1);
    expect(lakeLight(24)).toEqual(lakeLight(0));
    let previous = lakeLight(0);
    let maxPosition = 0;
    let maxOpacity = 0;
    for (let second = 5; second <= 86400; second += 5) {
      const current = lakeLight(second / 3600);
      for (const key of ['--orb-x', '--orb-offset'] as const) {
        maxPosition = Math.max(maxPosition, Math.abs(parseFloat(current[key]) - parseFloat(previous[key])));
      }
      for (const key of ['--night', '--haze', '--stars'] as const) {
        maxOpacity = Math.max(maxOpacity, Math.abs(current[key] - previous[key]));
      }
      previous = current;
    }
    expect(maxPosition).toBeLessThan(0.03);
    expect(maxOpacity).toBeLessThan(0.04);
  });
});
