import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Theme = 'dark' | 'light';
/** The exam the learner is preparing for (a blueprint id). */
export type Exam = 'ccna2' | 'np009';

interface Settings {
  theme: Theme;
  speed: number;
  /** Short sound cues for answers, checkpoints and completions. Off by default. */
  sound: boolean;
  /** Read narration aloud with the browser's own voices (guided mode, read buttons). Off by default. */
  readAloud: boolean;
  /** The learner's target exam, for the dashboard and Certification page. CCNA by default. */
  exam: Exam;
  /** Wide screens only: the main navigation is tucked away behind a tab at the left edge. */
  sidebarHidden: boolean;
  /** Wide screens only: the module guide beside a lesson is tucked away behind a tab. */
  lessonGuideHidden: boolean;
  setSidebarHidden(hidden: boolean): void;
  setLessonGuideHidden(hidden: boolean): void;
  setTheme(t: Theme): void;
  setSpeed(s: number): void;
  setSound(on: boolean): void;
  setReadAloud(on: boolean): void;
  setExam(e: Exam): void;
}

/** Playback speeds on offer. 1× is a calm pace for a first viewing; nothing faster than 1.5×, because
 * at 2× and above the steps went by too fast to follow. */
export const SPEEDS = [0.5, 0.75, 1, 1.5];
export const DEFAULT_SPEED = 1;

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      theme: 'dark',
      speed: DEFAULT_SPEED,
      sound: false,
      readAloud: false,
      exam: 'ccna2',
      sidebarHidden: false,
      lessonGuideHidden: false,
      setSidebarHidden: (sidebarHidden) => set({ sidebarHidden }),
      setLessonGuideHidden: (lessonGuideHidden) => set({ lessonGuideHidden }),
      setTheme: (theme) => set({ theme }),
      setSpeed: (speed) => set({ speed }),
      setSound: (sound) => set({ sound }),
      setReadAloud: (readAloud) => set({ readAloud }),
      setExam: (exam) => set({ exam }),
    }),
    {
      name: 'network-academy:settings',
      version: 3,
      storage: createJSONStorage(() => localStorage),
      migrate: migrateSettings,
    },
  ),
);

/** Migrations:
 * - 1 → 2: the default fell from 1× to 0.5×. A stored 1× was almost always the old default rather
 *   than a choice, so it moved to the new default.
 * - 2 → 3: steps last twice as long at each speed, so the old 0.5× is the new 1×. A stored speed is
 *   doubled in label terms (same pace as before) and snapped to the nearest speed still offered. */
export function migrateSettings(persisted: unknown, version: number): Partial<Settings> {
  const state = (persisted ?? {}) as Partial<Settings>;
  if (version >= 3 || typeof state.speed !== 'number') return state;
  if (version < 2 && state.speed === 1) return { ...state, speed: DEFAULT_SPEED };
  return { ...state, speed: nearestSpeed(state.speed * 2) };
}

export function nearestSpeed(s: number): number {
  return SPEEDS.reduce((best, x) => (Math.abs(x - s) < Math.abs(best - s) ? x : best), DEFAULT_SPEED);
}
