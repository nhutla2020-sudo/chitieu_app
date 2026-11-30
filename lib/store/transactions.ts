// Zustand store quản lý giao dịch toàn app

import { create } from "zustand";
import { nanoid } from "nanoid";
import type { Transaction, TransactionInput } from "../types";
import * as db from "../db";

interface TransactionStore {
  transactions: Transaction[];
  selectedDate: string;
  loading: boolean;

  load: () => Promise<void>;
  add: (input: TransactionInput, imageBase64?: string) => Promise<Transaction>;
  update: (tx: Transaction) => Promise<void>;
  remove: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
  selectDate: (date: string) => void;

  getByDate: (date: string) => Transaction[];
  getTotalsForDate: (date: string) => { income: number; expense: number };
  getTotalsForMonth: (yearMonth: string) => { income: number; expense: number };
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export const useTransactionStore = create<TransactionStore>((set, get) => ({
  transactions: [],
  selectedDate: todayISO(),
  loading: false,

  load: async () => {
    set({ loading: true });
    const txs = await db.getAllTransactions();
    set({ transactions: txs, loading: false });
  },

  add: async (input, imageBase64) => {
    const id = nanoid();
    let imageId: string | undefined;

    if (imageBase64) {
      imageId = id;
      await db.saveImage(id, imageBase64);
    }

    const tx: Transaction = {
      ...input,
      id,
      source: input.source ?? "manual",
      imageId,
      createdAt: new Date().toISOString(),
    };

    await db.addTransaction(tx);
    set((s) => ({ transactions: [...s.transactions, tx] }));
    return tx;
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
    await db.clearAllTransactions();
    set({ transactions: [] });
  },

  selectDate: (date) => set({ selectedDate: date }),

  getByDate: (date) => get().transactions.filter((t) => t.date === date),

  getTotalsForDate: (date) => {
    const txs = get().transactions.filter((t) => t.date === date);
    let income = 0;
    let expense = 0;
    for (const t of txs) {
      if (t.type === "income") income += t.amount;
      else if (t.type === "expense") expense += t.amount;
    }
    return { income, expense };
  },

  getTotalsForMonth: (yearMonth) => {
    const txs = get().transactions.filter((t) => t.date.startsWith(yearMonth));
    let income = 0;
    let expense = 0;
    for (const t of txs) {
      if (t.type === "income") income += t.amount;
      else if (t.type === "expense") expense += t.amount;
    }
    return { income, expense };
  },
}));