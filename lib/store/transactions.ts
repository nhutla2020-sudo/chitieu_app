import { create } from "zustand";
import { persist } from "zustand/middleware";
import * as db from "@/lib/db";
import { DEFAULT_CATEGORIES, type Category } from "@/lib/ocr/categoryMapper";
import type { Transaction } from "@/lib/types";

interface TransactionState {
  transactions: Transaction[];
  categories: Category[];
  selectedDate: string | null;
  loading: boolean;

  load: () => Promise<void>;
  add: (tx: Transaction) => Promise<void>;
  update: (tx: Transaction) => Promise<void>;
  remove: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  selectDate: (date: string | null) => void;
  getByDate: (date: string) => Transaction[];

  addCategory: (c: Category) => void;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  removeCategory: (id: string) => void;
  resetCategories: () => void;
}

export const useTransactionStore = create<TransactionState>()(
  persist(
    (set, get) => ({
      transactions: [],
      categories: DEFAULT_CATEGORIES,
      selectedDate: null,
      loading: false,

      load: async () => {
        set({ loading: true });
        const txs = await db.getAllTransactions();
        set({ transactions: txs, loading: false });
      },

      add: async (tx) => {
        await db.addTransaction(tx);
        set((s) => ({ transactions: [...s.transactions, tx] }));
      },

      update: async (tx) => {
        await db.updateTransaction(tx);
        set((s) => ({
          transactions: s.transactions.map((t) => (t.id === tx.id ? tx : t)),
        }));
      },

      remove: async (id) => {
        await db.deleteTransaction(id);
        set((s) => ({
          transactions: s.transactions.filter((t) => t.id !== id),
        }));
      },

      clearAll: async () => {
        await db.clearAll();
        set({ transactions: [] });
      },

      selectDate: (date) => set({ selectedDate: date }),

      getByDate: (date) => {
        return get().transactions.filter((t) => t.date === date);
      },

      // ===== QUẢN LÝ DANH MỤC =====
      addCategory: (c) =>
        set((s) => ({ categories: [...s.categories, c] })),

      updateCategory: (id, patch) =>
        set((s) => ({
          categories: s.categories.map((c) =>
            c.id === id ? { ...c, ...patch } : c
          ),
        })),

      removeCategory: (id) =>
        set((s) => ({
          categories: s.categories.filter((c) =>
            c.id === id ? c.isDefault : true
          ),
        })),

      resetCategories: () => set({ categories: DEFAULT_CATEGORIES }),
    }),
    {
      name: "transactions-store",
      // Chỉ persist categories, không persist transactions (vì đã có IndexedDB)
      partialize: (state) => ({ categories: state.categories }),
    }
  )
);