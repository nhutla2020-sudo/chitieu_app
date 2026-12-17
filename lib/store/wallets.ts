// Zustand store quản lý ví/tài khoản

import { create } from "zustand";
import type { Wallet } from "../types";
import * as walletsDb from "../wallets";

interface WalletStore {
  wallets: Wallet[];
  loading: boolean;
  load: () => Promise<void>;
  add: (input: Omit<Wallet, "id" | "createdAt">) => Promise<Wallet>;
  update: (wallet: Wallet) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export const useWalletStore = create<WalletStore>((set) => ({
  wallets: [],
  loading: false,

  load: async () => {
    set({ loading: true });
    try {
      const list = await walletsDb.ensureDefaultWallets();
      set({ wallets: list });
    } catch (error) {
      // Keep the last successfully loaded wallet list if IndexedDB is unavailable.
      console.error("Could not load wallets", error);
    } finally {
      set({ loading: false });
    }
  },

  add: async (input) => {
    const w = await walletsDb.addWallet(input);
    set((s) => ({ wallets: [...s.wallets, w] }));
    return w;
  },

  update: async (wallet) => {
    await walletsDb.updateWallet(wallet);
    set((s) => ({
      wallets: s.wallets.map((w) => (w.id === wallet.id ? wallet : w)),
    }));
  },

  remove: async (id) => {
    await walletsDb.deleteWallet(id);
    set((s) => ({ wallets: s.wallets.filter((w) => w.id !== id) }));
  },
}));
