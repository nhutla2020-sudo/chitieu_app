import { create } from "zustand";
import { persist } from "zustand/middleware";
import * as db from "@/lib/db";
import type { Transaction, TransactionInput } from "@/lib/types";

import { DEFAULT_CATEGORIES, type Category } from "@/lib/ocr/categoryMapper";

interface TransactionState {
  transactions: Transaction[];
  categories: Category[];
  selectedDate: string | null;
  loading: boolean;

  load: () => Promise<void>;
  // ✅ Sửa interface để nhận thêm imageBase64 (tùy chọn)
  add: (tx: TransactionInput, imageBase64?: string) => Promise<void>;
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

      // ✅ Cập nhật hàm add để nhận imageBase64 và lưu ảnh (nếu có)
      add: async (txInput, imageBase64) => {
  // ✅ Tự động tạo id và createdAt nếu đây là giao dịch mới
  const tx: Transaction = {
    ...txInput,
    id: crypto.randomUUID(), // Hoặc dùng uuid/nanoid nếu bạn có cài
    createdAt: new Date().toISOString(),
        source: txInput.source ?? "manual",   // ✅ thêm dòng này

  };
  
  await db.addTransaction(tx, imageBase64);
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
      partialize: (state) => ({ categories: state.categories }),
    }
  )
);