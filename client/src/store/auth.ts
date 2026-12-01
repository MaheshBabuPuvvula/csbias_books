import { create } from 'zustand';
import { api, tokenStore } from '../lib/api';
import type { User } from '../lib/types';

interface AuthState {
  user: User | null;
  ready: boolean;
  setSession: (token: string, user: User) => void;
  setUser: (u: User) => void;
  logout: () => void;
  bootstrap: () => Promise<void>;
}

export const useAuth = create<AuthState>()((set) => ({
  user: null,
  ready: false,
  setSession: (token, user) => { tokenStore.set(token); set({ user }); },
  setUser: (user) => set({ user }),
  logout: () => { tokenStore.set(null); set({ user: null }); },
  bootstrap: async () => {
    if (!tokenStore.get()) return set({ ready: true });
    try { set({ user: await api.me(), ready: true }); } catch { tokenStore.set(null); set({ user: null, ready: true }); }
  },
}));
