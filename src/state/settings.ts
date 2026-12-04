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

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      theme: 'dark',
      speed: 1,
      sound: false,
      readAloud: false,
      exam: 'ccna2',
      setTheme: (theme) => set({ theme }),
      setSpeed: (speed) => set({ speed }),
      setSound: (sound) => set({ sound }),
      setReadAloud: (readAloud) => set({ readAloud }),
      setExam: (exam) => set({ exam }),
    }),
    { name: 'network-academy:settings', version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);
