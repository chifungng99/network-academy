import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MIN_ACTIVE_DAYS,
  REMIND_AFTER_DAYS,
  backupReminder,
  requestProtection,
  snoozeUntil,
  storageProtection,
} from '@/lib/backup';

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;

describe('backup reminder', () => {
  it('stays quiet until there is progress worth keeping', () => {
    expect(backupReminder({ activeDays: MIN_ACTIVE_DAYS - 1, now: NOW })).toBeNull();
    expect(backupReminder({ activeDays: MIN_ACTIVE_DAYS, now: NOW })).toBe('never-exported');
  });

  it('reminds again once the last export is stale', () => {
    const fresh = NOW - (REMIND_AFTER_DAYS - 1) * DAY;
    const stale = NOW - (REMIND_AFTER_DAYS + 1) * DAY;
    expect(backupReminder({ activeDays: 10, lastExportAt: fresh, now: NOW })).toBeNull();
    expect(backupReminder({ activeDays: 10, lastExportAt: stale, now: NOW })).toBe('stale');
  });

  it('“Not now” hides it for a while, then it comes back', () => {
    const until = snoozeUntil(NOW);
    expect(backupReminder({ activeDays: 10, snoozedUntil: until, now: NOW + DAY })).toBeNull();
    expect(backupReminder({ activeDays: 10, snoozedUntil: until, now: until })).toBe('never-exported');
  });
});

describe('storage protection', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reports unsupported when the Storage API is missing', async () => {
    vi.stubGlobal('navigator', {});
    expect(await storageProtection()).toBe('unsupported');
    expect(await requestProtection()).toBe('unsupported');
  });

  it('reports what the browser decides', async () => {
    let granted = false;
    vi.stubGlobal('navigator', {
      storage: {
        persisted: async () => granted,
        persist: async () => (granted = true),
      },
    });
    expect(await storageProtection()).toBe('not-persisted');
    expect(await requestProtection()).toBe('persisted');
    expect(await storageProtection()).toBe('persisted');
  });

  it('treats a refusal or an error as not kept', async () => {
    vi.stubGlobal('navigator', {
      storage: {
        persisted: async () => false,
        persist: async () => {
          throw new Error('blocked');
        },
      },
    });
    expect(await requestProtection()).toBe('not-persisted');
  });
});
