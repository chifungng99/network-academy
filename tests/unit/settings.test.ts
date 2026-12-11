import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEED, SPEEDS, migrateSettings, useSettings } from '@/state/settings';
import { stepDuration } from '@/components/simulation/playback';

describe('playback speed', () => {
  it('defaults to 1×, and offers nothing faster than 1.5×', () => {
    expect(DEFAULT_SPEED).toBe(1);
    expect(useSettings.getInitialState().speed).toBe(1);
    expect(SPEEDS).toEqual([0.5, 0.75, 1, 1.5]);
  });

  it('plays a step at 1× as slowly as the old 0.5×', () => {
    expect(stepDuration({ transmissions: [{}] } as never)).toBe(1300 / 0.5);
  });

  it('keeps the pace a learner had before the rescale', () => {
    // Version 2 stored the old scale: 0.5 is today's 1×, 0.25 is 0.5×, and faster choices snap to 1.5×.
    expect(migrateSettings({ theme: 'light', speed: 0.5 }, 2)).toEqual({ theme: 'light', speed: 1 });
    expect(migrateSettings({ speed: 0.25 }, 2)).toEqual({ speed: 0.5 });
    expect(migrateSettings({ speed: 1 }, 2)).toEqual({ speed: 1.5 });
    expect(migrateSettings({ speed: 4 }, 2)).toEqual({ speed: 1.5 });
    // Version 1: a stored 1× was the old default, so it gets today's default.
    expect(migrateSettings({ speed: 1 }, 1)).toEqual({ speed: 1 });
    expect(migrateSettings({ speed: 0.75 }, 3)).toEqual({ speed: 0.75 });
    expect(migrateSettings(undefined, 1)).toEqual({});
  });
});
