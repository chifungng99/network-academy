import { create } from 'zustand';

export interface Toast {
  id: number;
  title: string;
  body?: string;
  tone: 'success' | 'info';
}

interface ToastState {
  toasts: Toast[];
  show(t: Omit<Toast, 'id'>): void;
  dismiss(id: number): void;
}

let next = 1;

/** Short-lived celebration and status messages (not persisted). */
export const useToasts = create<ToastState>()((set) => ({
  toasts: [],
  show: (t) => set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id: next++ }] })),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));
