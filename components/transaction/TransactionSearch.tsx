"use client";

import { useEffect, useMemo, useState } from "react";
import { Camera, Search } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDateVN, formatVND } from "@/lib/format";
import { getCategoryName } from "@/lib/ocr/categoryMapper";
import { useWalletStore } from "@/lib/store/wallets";
import type { Category } from "@/lib/ocr/categoryMapper";
import type { Transaction, TransactionType } from "@/lib/types";

interface TransactionSearchProps {
  transactions: Transaction[];
  categories: Category[];
}

export function TransactionSearch({ transactions, categories }: TransactionSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TransactionType | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [walletFilter, setWalletFilter] = useState("all");
  const wallets = useWalletStore((state) => state.wallets);
  const loadWallets = useWalletStore((state) => state.load);

  useEffect(() => {
    if (open) void loadWallets();
  }, [open, loadWallets]);

  const results = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return transactions
      .filter((transaction) => {
        if (typeFilter !== "all" && transaction.type !== typeFilter) return false;
        if (categoryFilter !== "all" && transaction.category !== categoryFilter) return false;
        if (walletFilter !== "all" && transaction.walletId !== walletFilter) return false;
        if (normalizedQuery) {
          const searchableText = `${transaction.note ?? ""} ${getCategoryName(
            transaction.category,
            categories
          )} ${transaction.bank ?? ""}`.toLowerCase();
          if (!searchableText.includes(normalizedQuery)) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
  }, [transactions, query, typeFilter, categoryFilter, walletFilter, categories]);

  const inputClass =
    "w-full min-h-12 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-3 py-2.5 text-sm text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--primary))] focus:outline-none focus:ring-4 focus:ring-[hsl(var(--ring))]/15";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Tìm giao dịch"
        className="soft-press flex min-h-11 items-center gap-2 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-4 text-sm font-semibold text-[hsl(var(--foreground))] shadow-md transition hover:border-[hsl(var(--primary))]/40 hover:bg-[hsl(var(--muted))]"
      >
        <Search size={17} className="text-[hsl(var(--primary-strong))]" />
        <span>Tìm kiếm</span>
      </button>

      <BottomSheet open={open} onClose={() => setOpen(false)} title="Tìm giao dịch">
        <div className="flex h-full min-h-0 flex-col gap-2 px-4 pb-1">
          <div className="shrink-0 space-y-2">
          <label className="sr-only" htmlFor="transaction-search-query">
            Tìm theo ghi chú, danh mục hoặc ngân hàng
          </label>
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3 top-3 text-slate-400" />
            <input
              id="transaction-search-query"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ghi chú, danh mục, ngân hàng..."
              className={`${inputClass} pl-9`}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="sr-only" htmlFor="transaction-search-type">Lọc theo loại giao dịch</label>
            <select
              id="transaction-search-type"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as TransactionType | "all")}
              className={inputClass}
            >
              <option value="all">Tất cả loại</option>
              <option value="expense">Chi tiêu</option>
              <option value="income">Thu nhập</option>
              <option value="transfer">Chuyển khoản</option>
            </select>

            <label className="sr-only" htmlFor="transaction-search-category">Lọc theo danh mục</label>
            <select
              id="transaction-search-category"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className={inputClass}
            >
              <option value="all">Tất cả danh mục</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>

            <label className="sr-only" htmlFor="transaction-search-wallet">Lọc theo ví hoặc tài khoản</label>
            <select
              id="transaction-search-wallet"
              value={walletFilter}
              onChange={(event) => setWalletFilter(event.target.value)}
              className={`${inputClass} col-span-2 sm:col-span-1`}
            >
              <option value="all">Tất cả ví</option>
              {wallets.map((wallet) => (
                <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
              ))}
            </select>
          </div>

          <div className="flex min-h-8 items-center justify-between">
            <p className="text-xs text-[hsl(var(--muted-foreground))]">{results.length} kết quả</p>
            {(query || typeFilter !== "all" || categoryFilter !== "all" || walletFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setTypeFilter("all");
                  setCategoryFilter("all");
                  setWalletFilter("all");
                }}
                className="soft-press min-h-10 rounded-xl px-2 text-xs font-semibold text-[hsl(var(--primary-strong))] hover:bg-[hsl(var(--accent))]"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
          </div>

          {results.length === 0 ? (
            <EmptyState
              icon={<Search size={20} />}
              title="Không tìm thấy giao dịch"
              description="Thử đổi từ khóa hoặc bộ lọc"
            />
          ) : (
            <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain">
              {results.map((transaction) => (
                <li
                  key={transaction.id}
                  className="flex items-center gap-2 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 p-3 transition-colors hover:bg-[hsl(var(--muted))]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[hsl(var(--foreground))]">
                      {transaction.note || "(không ghi chú)"}
                    </p>
                    <p className="flex flex-wrap items-center gap-1 text-xs text-[hsl(var(--muted-foreground))]">
                      {formatDateVN(transaction.date)} · {transaction.time} · {getCategoryName(transaction.category, categories)}
                      {transaction.source === "ocr" && <><span>·</span><Camera size={11} aria-label="Được quét bằng OCR" /></>}
                    </p>
                  </div>
                  <span className={transaction.type === "income" ? "shrink-0 text-sm font-semibold text-green-600 dark:text-green-400" : transaction.type === "expense" ? "shrink-0 text-sm font-semibold text-red-600 dark:text-red-400" : "shrink-0 text-sm font-semibold text-[hsl(var(--primary-strong))]"}>
                    {transaction.type === "income" ? "+" : transaction.type === "expense" ? "-" : ""}{formatVND(transaction.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </BottomSheet>
    </>
  );
}
