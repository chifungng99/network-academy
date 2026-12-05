/**
 * When the learner last exported their progress, and whether they've snoozed the reminder. Kept apart
 * from the progress data itself, so it isn't part of an export and an import doesn't change it.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { snoozeUntil } from '@/lib/backup';
import { downloadFile } from '@/lib/download';
import { useProgress } from './progress';

interface BackupState {
  lastExportAt?: number;
  snoozedUntil?: number;
  markExported(now?: number): void;
  snooze(now?: number): void;
}

export const useBackup = create<BackupState>()(
  persist(
    (set) => ({
      markExported: (now = Date.now()) => set({ lastExportAt: now, snoozedUntil: undefined }),
      snooze: (now = Date.now()) => set({ snoozedUntil: snoozeUntil(now) }),
    }),
    {
      name: 'network-academy:backup',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lastExportAt: s.lastExportAt, snoozedUntil: s.snoozedUntil }),
    },
  ),
);

/** Saves the progress export as a file and records when. */
export function exportProgressFile(now = Date.now()) {
  const json = useProgress.getState().exportData();
  downloadFile(
    json,
    `network-academy-progress-${new Date(now).toISOString().slice(0, 10)}.json`,
    'application/json',
  );
  useBackup.getState().markExported(now);
}
