import { create } from "zustand";
import type { Budget } from "../budget";
import * as budgetDb from "../budget";

interface BudgetStore {
  budgets: Budget[];
  loading: boolean;
  load: () => Promise<void>;
  getForMonth: (monthYear: string) => Budget | null;
  set: (monthYear: string, limit: number) => Promise<void>;
  remove: (monthYear: string) => Promise<void>;
}

export const useBudgetStore = create<BudgetStore>((set, get) => ({
  budgets: [],
  loading: false,

  load: async () => {
    set({ loading: true });
    const list = await budgetDb.getAllBudgets();
    set({ budgets: list, loading: false });
  },

  getForMonth: (monthYear) => {
    return get().budgets.find((b) => b.monthYear === monthYear) ?? null;
  },

  set: async (monthYear, limit) => {
    const b = await budgetDb.setBudget(monthYear, limit);
    set((s) => {
      const others = s.budgets.filter((x) => x.monthYear !== monthYear);
      return { budgets: [...others, b] };
    });
  },

  remove: async (monthYear) => {
    await budgetDb.deleteBudget(monthYear);
    set((s) => ({
      budgets: s.budgets.filter((b) => b.monthYear !== monthYear),
    }));
  },
}));