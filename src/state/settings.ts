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
  setTheme(t: Theme): void;
  setSpeed(s: number): void;
  setSound(on: boolean): void;
  setReadAloud(on: boolean): void;
  setExam(e: Exam): void;
}

export const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 4];
/** Simulations play at half speed unless the learner picks another: at 1× the first steps went by
 * before a newcomer knew where to look. */
export const DEFAULT_SPEED = 0.5;

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      theme: 'dark',
      speed: DEFAULT_SPEED,
      sound: false,
      readAloud: false,
      exam: 'ccna2',
      setTheme: (theme) => set({ theme }),
      setSpeed: (speed) => set({ speed }),
      setSound: (sound) => set({ sound }),
      setReadAloud: (readAloud) => set({ readAloud }),
      setExam: (exam) => set({ exam }),
    }),
    {
      name: 'network-academy:settings',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      migrate: migrateSettings,
    },
  ),
);

/** Version 1 → 2: the default speed fell from 1× to 0.5×. A stored 1× was almost always the old
 * default rather than a choice, so it moves to the new default; any other speed is kept. */
export function migrateSettings(persisted: unknown, version: number): Partial<Settings> {
  const state = (persisted ?? {}) as Partial<Settings>;
  if (version < 2 && state.speed === 1) return { ...state, speed: DEFAULT_SPEED };
  return state;
}
