import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '../lib/api';
import { useAuth } from './auth';

interface WishState {
  ids: string[];
  toggle: (id: string) => boolean;
  has: (id: string) => boolean;
  setIds: (ids: string[]) => void;
}

export const useWishlist = create<WishState>()(
  persist(
    (set, get) => ({
      ids: [],
      has: (id) => get().ids.includes(id),
      toggle: (id) => {
        const on = !get().ids.includes(id);
        const ids = on ? [...get().ids, id] : get().ids.filter((x) => x !== id);
        set({ ids });
        if (useAuth.getState().user) api.saveWishlist(ids).catch(() => undefined);
        return on;
      },
      setIds: (ids) => set({ ids }),
    }),
    { name: 'csbias.wishlist' },
  ),
);
