"use client";
import { PullToRefresh } from "@/components/ui/PullToRefresh";

import { Camera } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTransactionStore } from "@/lib/store/transactions";
import { formatVND, formatDateVN } from "@/lib/format";
import { CATEGORIES } from "@/lib/ocr/categoryMapper";
import type { TransactionType } from "@/lib/types";
import { EmptyState } from "@/components/ui/EmptyState";
import { Search } from "lucide-react";
export default function SearchPage() {
  const transactions = useTransactionStore((s) => s.transactions);
  const load = useTransactionStore((s) => s.load);
  const loading = useTransactionStore((s) => s.loading);

  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState<TransactionType | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  useEffect(() => {
    load();
  }, [load]);

  const results = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    return transactions
      .filter((t) => {
        if (typeFilter !== "all" && t.type !== typeFilter) return false;
        if (categoryFilter !== "all" && t.category !== categoryFilter)
          return false;
        if (qLower) {
          const haystack = `${t.note ?? ""} ${t.category} ${t.bank ?? ""}`.toLowerCase();
          if (!haystack.includes(qLower)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
  }, [transactions, q, typeFilter, categoryFilter]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-[hsl(var(--muted-foreground))]">Đang tải…</p>
      </main>
    );
  }

  return (
    <PullToRefresh onRefresh={load}>
    <main className="min-h-screen bg-[hsl(var(--background))] px-3 py-4 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-4 text-2xl font-bold text-[hsl(var(--primary))]">
          Tìm kiếm
        </h1>

        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm theo ghi chú, danh mục, ngân hàng..."
          className="mb-3 w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm"
        />

        <div className="mb-3 grid grid-cols-2 gap-2">
          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as TransactionType | "all")
            }
            className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-2 text-sm"
          >
            <option value="all">Tất cả loại</option>
            <option value="expense">Chi tiêu</option>
            <option value="income">Thu nhập</option>
            <option value="transfer">Chuyển khoản</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-2 text-sm"
          >
            <option value="all">Tất cả danh mục</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <p className="mb-2 text-xs text-[hsl(var(--muted-foreground))]">
          {results.length} kết quả
        </p>
        {results.length === 0 ? (
  <EmptyState
    icon={<Search size={20} />}
    title="Không tìm thấy giao dịch"
    description="Thử đổi từ khóa hoặc bộ lọc"
  />
) : (
        <ul className="space-y-1.5">
          {results.map((t) => (
            <li
              key={t.id}
              className="flex items-center gap-2 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {t.note || "(không ghi chú)"}
                </p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  {formatDateVN(t.date)} · {t.time} · {t.category}
                  {t.source === "ocr" && " · "}
                  {t.source === "ocr" && <Camera size={10} className="inline" />}                </p>
              </div>
              <span
                className={[
                  "shrink-0 text-sm font-semibold",
                  t.type === "income"
                    ? "text-green-600"
                    : t.type === "expense"
                    ? "text-red-600"
                    : "text-blue-600",
                ].join(" ")}
              >
                {t.type === "income" ? "+" : t.type === "expense" ? "-" : ""}
                {formatVND(t.amount)}
              </span>
            </li>
          ))}
        </ul>
)}
      </div>
    </main>
    </PullToRefresh>
  );
}