"use client";

import { useEffect, useMemo, useState } from "react";
import { useTransactionStore } from "@/lib/store/transactions";
import { formatVND } from "@/lib/format";
import { CATEGORIES } from "@/lib/ocr/categoryMapper";

export default function StatsPage() {
  const transactions = useTransactionStore((s) => s.transactions);
  const load = useTransactionStore((s) => s.load);
  const loading = useTransactionStore((s) => s.loading);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  useEffect(() => {
    load();
  }, [load]);

  const ym = `${currentMonth.getFullYear()}-${String(
    currentMonth.getMonth() + 1
  ).padStart(2, "0")}`;

  const monthly = useMemo(
    () => transactions.filter((t) => t.date.startsWith(ym)),
    [transactions, ym]
  );

  const { income, expense } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const t of monthly) {
      if (t.type === "income") inc += t.amount;
      else if (t.type === "expense") exp += t.amount;
    }
    return { income: inc, expense: exp };
  }, [monthly]);

  // Tổng chi theo danh mục
  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of monthly) {
      if (t.type !== "expense") continue;
      map[t.category] = (map[t.category] ?? 0) + t.amount;
    }
    return Object.entries(map)
      .map(([id, total]) => {
        const cat = CATEGORIES.find((c) => c.id === id);
        return { id, name: cat?.name ?? id, total };
      })
      .sort((a, b) => b.total - a.total);
  }, [monthly]);

  const maxExpense = byCategory[0]?.total ?? 1;
  const monthLabel = `Tháng ${currentMonth.getMonth() + 1}/${currentMonth.getFullYear()}`;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-[hsl(var(--muted-foreground))]">Đang tải…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[hsl(var(--background))] px-3 py-4 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-4 text-2xl font-bold text-[hsl(var(--primary))]">
          Thống kê
        </h1>

        {/* Header tháng */}
        <div className="mb-4 flex items-center justify-between">
          <button
            onClick={() =>
              setCurrentMonth(
                new Date(
                  currentMonth.getFullYear(),
                  currentMonth.getMonth() - 1,
                  1
                )
              )
            }
            className="rounded-md px-2 py-1 text-sm hover:bg-[hsl(var(--muted))]"
          >
            ◀
          </button>
          <h2 className="text-base font-semibold">{monthLabel}</h2>
          <button
            onClick={() =>
              setCurrentMonth(
                new Date(
                  currentMonth.getFullYear(),
                  currentMonth.getMonth() + 1,
                  1
                )
              )
            }
            className="rounded-md px-2 py-1 text-sm hover:bg-[hsl(var(--muted))]"
          >
            ▶
          </button>
        </div>

        {/* Tổng thu/chi */}
        <div className="mb-4 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3">
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              Tổng thu
            </p>
            <p className="text-base font-bold text-green-600">
              +{formatVND(income)}
            </p>
          </div>
          <div className="rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3">
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              Tổng chi
            </p>
            <p className="text-base font-bold text-red-600">
              -{formatVND(expense)}
            </p>
          </div>
        </div>

        {/* Chi theo danh mục */}
        <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
          <h3 className="mb-3 text-sm font-semibold">Chi theo danh mục</h3>
          {byCategory.length === 0 ? (
            <p className="text-sm text-[hsl(var(--muted-foreground))]">
              Chưa có chi tiêu nào trong tháng này.
            </p>
          ) : (
            <div className="space-y-3">
              {byCategory.map((c) => (
                <div key={c.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium">{c.name}</span>
                    <span className="text-red-600">{formatVND(c.total)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[hsl(var(--muted))]">
                    <div
                      className="h-full rounded-full bg-red-500"
                      style={{ width: `${(c.total / maxExpense) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}