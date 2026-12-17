import { create } from "zustand";
import * as db from "@/lib/db";
import type { LoanRecord } from "@/lib/types";

interface LoanStore {
  loans: LoanRecord[];
  loading: boolean;
  load: () => Promise<void>;
  add: (loan: Omit<LoanRecord, "id" | "createdAt">) => Promise<void>;
  update: (loan: LoanRecord) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export const useLoanStore = create<LoanStore>((set) => ({
  loans: [],
  loading: false,
  load: async () => {
    set({ loading: true });
    try {
      set({ loans: await db.getAllLoans() });
    } finally {
      set({ loading: false });
    }
  },
  add: async (loan) => {
    const record: LoanRecord = {
      ...loan,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    const next = [...(await db.getAllLoans()), record];
    await db.saveAllLoans(next);
    set({ loans: next });
  },
  update: async (loan) => {
    const next = (await db.getAllLoans()).map((item) =>
      item.id === loan.id ? loan : item
    );
    await db.saveAllLoans(next);
    set({ loans: next });
  },
  remove: async (id) => {
    const next = (await db.getAllLoans()).filter((loan) => loan.id !== id);
    await db.saveAllLoans(next);
    set({ loans: next });
  },
}));
