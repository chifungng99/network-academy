import { describe, expect, it } from 'vitest';
import { DEFAULT_SPEED, migrateSettings, useSettings } from '@/state/settings';

describe('playback speed', () => {
  it('defaults to half speed', () => {
    expect(DEFAULT_SPEED).toBe(0.5);
    expect(useSettings.getInitialState().speed).toBe(0.5);
  });

  it('moves the old 1× default to half speed, and keeps any other choice', () => {
    expect(migrateSettings({ theme: 'light', speed: 1 }, 1)).toEqual({ theme: 'light', speed: 0.5 });
    expect(migrateSettings({ speed: 2 }, 1)).toEqual({ speed: 2 });
    expect(migrateSettings({ speed: 1 }, 2)).toEqual({ speed: 1 });
    expect(migrateSettings(undefined, 1)).toEqual({});
  });
});
