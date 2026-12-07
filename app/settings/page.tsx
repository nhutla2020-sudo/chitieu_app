"use client";

import { useState, useEffect } from "react";
import { Moon, Sun, Trash2, Pencil, Copy, ClipboardPaste, X, Check } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { useTransactionStore } from "@/lib/store/transactions";
import { useWalletStore } from "@/lib/store/wallets";
import { WalletCard } from "@/components/wallet/WalletCard";
import { WalletForm } from "@/components/wallet/WalletForm";
import * as db from "@/lib/db";
import type { Transaction, Wallet } from "@/lib/types";
import { CategoryManager } from "@/components/settings/CategoryManager";

export default function SettingsPage() {
  const transactions = useTransactionStore((s) => s.transactions);
  const load = useTransactionStore((s) => s.load);
  const clearAll = useTransactionStore((s) => s.clearAll);

  const wallets = useWalletStore((s) => s.wallets);
  const loadWallets = useWalletStore((s) => s.load);

  const { theme, setTheme } = useTheme();

  const [walletFormOpen, setWalletFormOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);

  // Trạng thái cho Modal Nhập/Xuất Code
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [codeMode, setCodeMode] = useState<"export" | "import">("export");
  const [importCode, setImportCode] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    load();
    loadWallets();
  }, [load, loadWallets]);

  // Tạo mã Code (Mã hóa JSON thành Base64)
  const generateCode = () => {
    const data = { transactions, wallets, version: 1 };
    const jsonStr = JSON.stringify(data);
    // Dùng encodeURIComponent để hỗ trợ tiếng Việt
    return btoa(unescape(encodeURIComponent(jsonStr)));
  };

  const handleCopy = () => {
    const code = generateCode();
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success("Đã copy mã Code!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleImport = async () => {
    try {
      if (!importCode.trim()) return toast.error("Vui lòng dán mã Code!");
      
      // Giải mã Base64
      const jsonStr = decodeURIComponent(escape(atob(importCode.trim())));
      const data = JSON.parse(jsonStr);

      if (!data.transactions || !Array.isArray(data.transactions)) {
        throw new Error("Mã Code không hợp lệ!");
      }

      // Ghi đè dữ liệu
      await db.saveAllTransactions(data.transactions);
      
      // Nếu có dữ liệu ví thì bạn có thể thêm logic ghi đè ví ở đây
      // Ví dụ: useWalletStore.setState({ wallets: data.wallets });

      await load();
      toast.success(`Đã nhập ${data.transactions.length} giao dịch thành công!`);
      setCodeModalOpen(false);
      setImportCode("");
    } catch (error) {
      toast.error("Mã Code không hợp lệ hoặc bị lỗi!");
    }
  };

  function exportCSV() {
    const headers = ["Ngày", "Giờ", "Loại", "Số tiền", "Danh mục", "Ghi chú", "Phương thức", "Ngân hàng"];
    const rows = transactions.map((t) => [
      t.date, t.time, t.type, t.amount, t.category, (t.note ?? "").replace(/"/g, '""'), t.method, t.bank ?? "",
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
      <div className="mx-auto max-w-2xl space-y-4 pb-24">
        <h1 className="mb-4 text-2xl font-bold text-teal-600 dark:text-teal-400">
          Cài đặt
        </h1>

        {/* Giao diện */}
        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
          <h2 className="mb-3 text-sm font-semibold text-[hsl(var(--foreground))]">
            Giao diện
          </h2>
          <label className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {theme === "dark" ? (
                <Moon size={18} className="text-teal-500" />
              ) : (
                <Sun size={18} className="text-yellow-500" />
              )}
              <span className="text-sm font-medium text-[hsl(var(--foreground))]">
                {theme === "dark" ? "Chế độ tối" : "Chế độ sáng"}
              </span>
            </div>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              type="button"
              role="switch"
              aria-checked={theme === "dark"}
              className={[
                "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                theme === "dark"
                  ? "bg-teal-500"
                  : "bg-[hsl(var(--muted-foreground))]/40",
              ].join(" ")}
            >
              <span
                className={[
                  "inline-block h-5 w-5 transform rounded-full transition-transform",
                  "bg-white shadow-md ring-1 ring-black/10",
                  "dark:ring-white/20",
                  theme === "dark" ? "translate-x-[22px]" : "translate-x-[2px]",
                ].join(" ")}
              />
            </button>
          </label>
          <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">
            Dark mode tự động lưu, áp dụng cho toàn bộ app
          </p>
        </section>

        {/* Ví */}
        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[hsl(var(--foreground))]">
              Ví / Tài khoản
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingWallet(null);
                setWalletFormOpen(true);
              }}
              className="rounded-md bg-teal-600 px-2 py-1 text-xs font-medium text-white hover:opacity-90"
            >
              + Thêm ví
            </button>
          </div>
          <div className="space-y-1.5">
            {wallets.map((w) => (
              <div key={w.id} className="flex items-center gap-1">
                <div className="min-w-0 flex-1">
                  <WalletCard wallet={w} transactions={transactions} />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingWallet(w);
                    setWalletFormOpen(true);
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                  aria-label="Sửa ví"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Xóa ví "${w.name}"?\n\nGiao dịch liên quan vẫn được giữ.`)) {
                      useWalletStore.getState().remove(w.id);
                      toast.success(`Đã xóa ví "${w.name}"`);
                    }
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                  aria-label="Xóa ví"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* DANH MỤC */}
        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
          <CategoryManager />
        </section>

        {/* Dữ liệu */}
        <section className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4">
          <h2 className="mb-3 text-sm font-semibold text-[hsl(var(--foreground))]">
            Dữ liệu
          </h2>
          <p className="mb-3 text-xs text-[hsl(var(--muted-foreground))]">
            {transactions.length} giao dịch đang lưu
          </p>
          <div className="space-y-2">
            {/* ✅ Thay thế nút Xuất/Nhập JSON bằng nút Nhập/Xuất Code */}
            <button
              onClick={() => {
                setCodeMode("export");
                setCodeModalOpen(true);
              }}
              type="button"
              className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
            >
              📦 Xuất mã Code (Sao lưu)
            </button>
            <button
              onClick={() => {
                setCodeMode("import");
                setCodeModalOpen(true);
              }}
              type="button"
              className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
            >
              📥 Nhập mã Code (Khôi phục)
            </button>
            
            <button
              onClick={exportCSV}
              type="button"
              className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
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

        <p className="pb-4 text-center text-xs text-[hsl(var(--muted-foreground))]">
          Chi Tiêu v0.1 · Dữ liệu lưu trên máy bạn
        </p>
      </div>

      {/* Modal thêm/sửa ví */}
      <WalletForm
        open={walletFormOpen}
        initial={editingWallet}
        onClose={() => setWalletFormOpen(false)}
        onSave={async (data) => {
          if (editingWallet) {
            await useWalletStore.getState().update({
              ...editingWallet,
              ...data,
            });
            toast.success("Đã cập nhật ví");
          } else {
            await useWalletStore.getState().add(data);
            toast.success(`Đã thêm ví "${data.name}"`);
          }
        }}
      />

      {/* ✅ Modal Nhập/Xuất Mã Code */}
      {codeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-[hsl(var(--card))] p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-[hsl(var(--foreground))]">
                {codeMode === "export" ? "Xuất mã Code" : "Nhập mã Code"}
              </h3>
              <button 
                onClick={() => setCodeModalOpen(false)} 
                className="text-[hsl(var(--muted-foreground))] hover:text-red-500"
              >
                <X size={20} />
              </button>
            </div>

            {codeMode === "export" ? (
              <div className="space-y-3">
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  Copy đoạn mã dưới đây để sao lưu hoặc chuyển sang thiết bị khác.
                </p>
                <div className="relative">
                  <textarea
                    readOnly
                    value={generateCode()}
                    className="h-24 w-full resize-none rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2 text-[10px] font-mono text-[hsl(var(--foreground))]"
                  />
                  <button
                    onClick={handleCopy}
                    className="absolute bottom-2 right-2 flex items-center gap-1 rounded-md bg-teal-600 px-2 py-1 text-xs font-medium text-white hover:opacity-90"
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    {copied ? "Đã copy" : "Copy"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  Dán mã Code bạn đã copy từ thiết bị khác vào đây. <br/>
                  <span className="font-semibold text-red-500">Lưu ý: Dữ liệu hiện tại sẽ bị ghi đè!</span>
                </p>
                <textarea
                  value={importCode}
                  onChange={(e) => setImportCode(e.target.value)}
                  placeholder="Dán mã code vào đây..."
                  className="h-24 w-full resize-none rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2 text-[10px] font-mono text-[hsl(var(--foreground))] focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
                <button
                  onClick={handleImport}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 py-2 text-sm font-medium text-white hover:opacity-90"
                >
                  <ClipboardPaste size={16} />
                  Nhập dữ liệu
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}