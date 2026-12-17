import { create } from "zustand";
import * as db from "@/lib/db";
import type { MonthlyBill } from "@/lib/types";

interface MonthlyBillStore {
  bills: MonthlyBill[];
  loading: boolean;
  load: () => Promise<void>;
  add: (bill: Omit<MonthlyBill, "id" | "createdAt">) => Promise<void>;
  update: (bill: MonthlyBill) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export const useMonthlyBillStore = create<MonthlyBillStore>((set) => ({
  bills: [],
  loading: false,
  load: async () => {
    set({ loading: true });
    try {
      set({ bills: await db.getAllMonthlyBills() });
    } finally {
      set({ loading: false });
    }
  },
  add: async (bill) => {
    const record: MonthlyBill = {
      ...bill,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    const next = [...(await db.getAllMonthlyBills()), record];
    await db.saveAllMonthlyBills(next);
    set({ bills: next });
  },
  update: async (bill) => {
    const next = (await db.getAllMonthlyBills()).map((item) =>
      item.id === bill.id ? bill : item
    );
    await db.saveAllMonthlyBills(next);
    set({ bills: next });
  },
  remove: async (id) => {
    const next = (await db.getAllMonthlyBills()).filter((bill) => bill.id !== id);
    await db.saveAllMonthlyBills(next);
    set({ bills: next });
  },
}));
