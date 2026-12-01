"use client";
import { Trash2 } from "lucide-react";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useTransactionStore } from "@/lib/store/transactions";
import * as db from "@/lib/db";
import type { Transaction } from "@/lib/types";
import { toast } from "sonner";
export default function SettingsPage() {
  const transactions = useTransactionStore((s) => s.transactions);
  const load = useTransactionStore((s) => s.load);
  const clearAll = useTransactionStore((s) => s.clearAll);

  const [dark, setDark] = useState(false);

  useEffect(() => {
    load();
    // Load theme từ localStorage
    const saved = localStorage.getItem("theme");
    if (saved === "dark") {
      setDark(true);
      document.documentElement.classList.add("dark");
    }
  }, [load]);

  function toggleDark() {
    const next = !dark;
    setDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }

  function exportJSON() {
    const data = JSON.stringify(transactions, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chitieu-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importJSON(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Transaction[];
      if (!Array.isArray(parsed)) throw new Error("Sai format");
      await db.saveAllTransactions(parsed);
      await load();
      toast.success(`Đã nhập ${parsed.length} giao dịch`);
    } catch (err) {
      toast.error("File không hợp lệ")
      console.error(err);
    }
    e.target.value = "";
  }

  function exportCSV() {
    const headers = ["Ngày", "Giờ", "Loại", "Số tiền", "Danh mục", "Ghi chú", "Phương thức", "Ngân hàng"];
    const rows = transactions.map((t) => [
      t.date,
      t.time,
      t.type,
      t.amount,
      t.category,
      (t.note ?? "").replace(/"/g, '""'),
      t.method,
      t.bank ?? "",
    ]);
    const csv = [
      headers.join(","),
      ...rows.map((r) => r.map((c) => `"${c}"`).join(",")),
    ].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chitieu-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleClearAll() {
    if (!confirm("Xóa TOÀN BỘ giao dịch? Không hoàn tác được.")) return;
    if (!confirm("Chắc chắn chưa? Bấm OK để xóa.")) return;
    await clearAll();
    toast.success("Đã xóa toàn bộ dữ liệu");
  }

  return (
    <main className="min-h-screen bg-[hsl(var(--background))] px-3 py-4 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-2xl font-bold text-[hsl(var(--primary))]">
          Cài đặt
        </h1>

        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
          <h2 className="mb-3 text-sm font-semibold">Giao diện</h2>
          <label className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {dark ? (
                <Moon size={18} className="text-[hsl(var(--primary))]" />
              ) : (
                <Sun size={18} className="text-yellow-500" />
              )}
              <span className="text-sm font-medium">
                {dark ? "Chế độ tối" : "Chế độ sáng"}
              </span>
            </div>
            <button
              onClick={toggleDark}
              type="button"
              role="switch"
              aria-checked={dark}
              className={[
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                dark
                  ? "bg-[hsl(var(--primary))]"
                  : "bg-[hsl(var(--muted-foreground))]/40",
              ].join(" ")}
            >
              <span
                className={[
                  "inline-block h-5 w-5 transform rounded-full transition-transform",
                  "bg-white shadow-md ring-1 ring-black/10",
                  "dark:ring-white/20",
                  dark ? "translate-x-[22px]" : "translate-x-[2px]",
                ].join(" ")}
              />
            </button>
          </label>
          <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">
            Dark mode tự động lưu, áp dụng cho toàn bộ app
          </p>
        </section>

        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
          <h2 className="mb-3 text-sm font-semibold">Dữ liệu</h2>
          <p className="mb-3 text-xs text-[hsl(var(--muted-foreground))]">
            {transactions.length} giao dịch đang lưu
          </p>
          <div className="space-y-2">
            <button
              onClick={exportJSON}
              className="w-full rounded-md border border-[hsl(var(--border))] px-3 py-2 text-sm font-medium hover:bg-[hsl(var(--muted))]"
            >
              ⬇ Xuất JSON (backup)
            </button>
            <label className="block">
              <span className="block w-full cursor-pointer rounded-md border border-[hsl(var(--border))] px-3 py-2 text-center text-sm font-medium hover:bg-[hsl(var(--muted))]">
                ⬆ Nhập JSON (restore)
              </span>
              <input
                type="file"
                accept=".json"
                onChange={importJSON}
                className="hidden"
              />
            </label>
            <button
              onClick={exportCSV}
              className="w-full rounded-md border border-[hsl(var(--border))] px-3 py-2 text-sm font-medium hover:bg-[hsl(var(--muted))]"
            >
              📄 Xuất CSV (Excel)
            </button>
            <button
              onClick={handleClearAll}
              type="button"
              className="w-full rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium !text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:!text-red-300 dark:hover:bg-red-950/60"
            >
              <span className="flex items-center justify-center gap-1">
                <Trash2 size={14} /> Xóa toàn bộ dữ liệu
              </span>
            </button>
          </div>
        </section>

        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
          <h2 className="mb-3 text-sm font-semibold">Hướng dẫn</h2>
          <p className="text-xs text-[hsl(var(--muted-foreground))]">
            Để tự động ghi giao dịch từ ảnh chụp màn hình ngân hàng, xem hướng
            dẫn Shortcuts (sẽ có ở Đợt 5).
          </p>
        </section>

        <p className="pb-4 text-center text-xs text-[hsl(var(--muted-foreground))]">
          Chi Tiêu v0.1 · Dữ liệu lưu trên máy bạn
        </p>
      </div>
    </main>
  );
}