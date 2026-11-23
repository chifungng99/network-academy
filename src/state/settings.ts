import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Theme = 'dark' | 'light';

interface Settings {
  theme: Theme;
  speed: number;
  setTheme(t: Theme): void;
  setSpeed(s: number): void;
}

export const SPEEDS = [0.25, 0.5, 1, 1.5, 2, 4];

export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      theme: 'dark',
      speed: 1,
      setTheme: (theme) => set({ theme }),
      setSpeed: (speed) => set({ speed }),
    }),
    { name: 'network-academy:settings', version: 1, storage: createJSONStorage(() => localStorage) },
  ),
);
