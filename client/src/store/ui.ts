import { create } from 'zustand';
import type { Book } from '../lib/types';

interface Toast { id: number; title: string; body?: string; tone?: 'success' | 'error' | 'info' }

interface UiState {
  reader: Book | null;
  quickView: Book | null;
  searchOpen: boolean;
  toasts: Toast[];
  openReader: (b: Book | null) => void;
  openQuickView: (b: Book | null) => void;
  setSearch: (o: boolean) => void;
  toast: (t: Omit<Toast, 'id'>) => void;
  dismiss: (id: number) => void;
}

let n = 0;
export const useUi = create<UiState>()((set) => ({
  reader: null,
  quickView: null,
  searchOpen: false,
  toasts: [],
  openReader: (reader) => set({ reader, quickView: null }),
  openQuickView: (quickView) => set({ quickView }),
  setSearch: (searchOpen) => set({ searchOpen }),
  toast: (t) => {
    const id = ++n;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { ...t, id }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 3800);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));

export const toast = (title: string, body?: string, tone: Toast['tone'] = 'success') => useUi.getState().toast({ title, body, tone });
