/**
 * Keeping progress safe (milestone 7.1). Progress lives only in this browser's storage, and browsers
 * may clear it: Safari, for example, can delete a site's stored data after about a week of browsing
 * without a visit. Two defences, both in the learner's hands:
 *  - a reminder to export a backup, once there's progress worth keeping and no recent export;
 *  - asking the browser to keep the data (`navigator.storage.persist()`). Browsers decide for
 *    themselves (Chromium by engagement; Firefox asks the learner), so it's offered as a button, never
 *    requested silently, and an export stays the only sure backup.
 */

const DAY = 86_400_000;
/** Remind when the last export is older than this. */
export const REMIND_AFTER_DAYS = 14;
/** "Not now" hides the reminder for this long. */
export const SNOOZE_DAYS = 7;
/** Progress worth backing up: activity on at least this many days. */
export const MIN_ACTIVE_DAYS = 3;

export type BackupReminder = 'never-exported' | 'stale' | null;

export function backupReminder(input: {
  activeDays: number;
  lastExportAt?: number;
  snoozedUntil?: number;
  now: number;
}): BackupReminder {
  const { activeDays, lastExportAt, snoozedUntil, now } = input;
  if (activeDays < MIN_ACTIVE_DAYS) return null;
  if (snoozedUntil !== undefined && now < snoozedUntil) return null;
  if (lastExportAt === undefined) return 'never-exported';
  return now - lastExportAt > REMIND_AFTER_DAYS * DAY ? 'stale' : null;
}

export const snoozeUntil = (now: number) => now + SNOOZE_DAYS * DAY;

export type Protection = 'persisted' | 'not-persisted' | 'unsupported';

/** Whether the browser has agreed to keep this site's storage. */
export async function storageProtection(): Promise<Protection> {
  const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
  if (!storage?.persisted || !storage.persist) return 'unsupported';
  try {
    return (await storage.persisted()) ? 'persisted' : 'not-persisted';
  } catch {
    return 'unsupported';
  }
}

/** Asks the browser to keep this site's storage. Call it only from a click: Firefox shows a prompt. */
export async function requestProtection(): Promise<Protection> {
  const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
  if (!storage?.persist) return 'unsupported';
  try {
    return (await storage.persist()) ? 'persisted' : 'not-persisted';
  } catch {
    return 'not-persisted';
  }
}
