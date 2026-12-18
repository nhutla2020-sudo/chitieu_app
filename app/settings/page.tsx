"use client";

import { useState, useEffect } from "react";
import { Moon, Sun, Trash2, Pencil, Copy, ClipboardPaste, X, Check, Download, Upload, FileSpreadsheet } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { useTransactionStore } from "@/lib/store/transactions";
import { useWalletStore } from "@/lib/store/wallets";
import { useBudgetStore } from "@/lib/store/budget"; // ✅ Thêm import BudgetStore
import { WalletCard } from "@/components/wallet/WalletCard";
import { WalletForm } from "@/components/wallet/WalletForm";
import * as db from "@/lib/db";
import type { Transaction, Wallet } from "@/lib/types";
import { CategoryManager } from "@/components/settings/CategoryManager";
import { useLoanStore } from "@/lib/store/loans";
import { useMonthlyBillStore } from "@/lib/store/monthlyBills";

export default function SettingsPage() {
  const transactions = useTransactionStore((s) => s.transactions);
  const categories = useTransactionStore((s) => s.categories); // ✅ Lấy danh mục
  const load = useTransactionStore((s) => s.load);
  const clearAll = useTransactionStore((s) => s.clearAll);

  const wallets = useWalletStore((s) => s.wallets);
  const loadWallets = useWalletStore((s) => s.load);

  const budgets = useBudgetStore((s) => s.budgets); // ✅ Lấy ngân sách
  const loadBudgets = useBudgetStore((s) => s.load); // ✅ Lấy hàm load ngân sách

  const loans = useLoanStore((s) => s.loans);
  const loadLoans = useLoanStore((s) => s.load);
  const monthlyBills = useMonthlyBillStore((s) => s.bills);
  const loadMonthlyBills = useMonthlyBillStore((s) => s.load);

  const { theme, setTheme } = useTheme();

  const [walletFormOpen, setWalletFormOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);

  // Trạng thái cho Modal Nhập/Xuất Code
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [codeMode, setCodeMode] = useState<"export" | "import">("export");
  const [importCode, setImportCode] = useState("");
  const [copied, setCopied] = useState(false);

    const handleCopy = () => {
    const code = generateCode();
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success("Đã copy mã Code!");
    setTimeout(() => setCopied(false), 2000);
  };
  useEffect(() => {
    load();
    loadWallets();
    loadBudgets(); // ✅ Load ngân sách
    loadLoans();
    loadMonthlyBills();
  }, [load, loadWallets, loadBudgets, loadLoans, loadMonthlyBills]);

    // ==========================================
  // 1. XUẤT MÃ CODE (Chuẩn UTF-8 mới)
  // ==========================================
  const generateCode = () => {
    const data = {
      transactions,
      wallets,
      budgets,
      loans,
      monthlyBills,
      categories,
      version: 1,
      exportedAt: new Date().toISOString()
    };
    const jsonStr = JSON.stringify(data);
    
    // ✅ Dùng TextEncoder để mã hóa an toàn mọi ký tự tiếng Việt
    const bytes = new TextEncoder().encode(jsonStr);
    const binString = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
    return btoa(binString);
  };

  // ==========================================
  // 2. NHẬP MÃ CODE (Chuẩn UTF-8 mới)
  // ==========================================
    const handleImport = async () => {
    try {
      if (!importCode.trim()) return toast.error("Vui lòng dán mã Code!");
      
      const binString = atob(importCode.trim());
      const bytes = Uint8Array.from(binString, (m) => m.codePointAt(0)!);
      const jsonStr = new TextDecoder().decode(bytes);
      
      const data = JSON.parse(jsonStr);

      if (!data.transactions || !Array.isArray(data.transactions)) {
        throw new Error("Mã Code không hợp lệ!");
      }

      // 1. Lưu Giao dịch
      await db.saveAllTransactions(data.transactions);
      
      // 2. Lưu Ví (Gọi hàm vừa thêm)
      if (data.wallets && Array.isArray(data.wallets)) {
        await db.saveAllWallets(data.wallets);
        useWalletStore.setState({ wallets: data.wallets });
      }

      // 3. Lưu Ngân sách (Gọi hàm vừa thêm)
      if (data.budgets && Array.isArray(data.budgets)) {
        await db.saveAllBudgets(data.budgets);
        useBudgetStore.setState({ budgets: data.budgets });
      }

      const restoredLoans = Array.isArray(data.loans) ? data.loans : [];
      await db.saveAllLoans(restoredLoans);
      useLoanStore.setState({ loans: restoredLoans });

      const restoredBills = Array.isArray(data.monthlyBills) ? data.monthlyBills : [];
      await db.saveAllMonthlyBills(restoredBills);
      useMonthlyBillStore.setState({ bills: restoredBills });

      // 4. Lưu Danh mục
      if (data.categories && Array.isArray(data.categories)) {
        useTransactionStore.setState({ categories: data.categories });
      }

      // 5. Load lại toàn bộ giao diện
      await load();
      await loadWallets();
      await loadBudgets();
      await loadLoans();
      await loadMonthlyBills();

      toast.success(`Đã khôi phục toàn bộ dữ liệu thành công!`);
      setCodeModalOpen(false);
      setImportCode("");
    } catch (error) {
      toast.error("Mã Code không hợp lệ hoặc bị lỗi!");
      console.error(error);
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
    if (!confirm("Xóa TOÀN BỘ dữ liệu (Giao dịch, Ví, Ngân sách, Khoản mượn, Hóa đơn và Danh mục)? Không hoàn tác được.")) return;
    if (!confirm("Chắc chắn chưa? Bấm OK để xóa sạch mọi thứ.")) return;

    try {
      // 1. Xóa toàn bộ giao dịch (đã có sẵn)
      await clearAll(); 

      // 2. Xóa toàn bộ Ví (Quan trọng: Phải xóa cả trong DB và Store)
      await db.saveAllWallets([]); // Xóa trong Database
      useWalletStore.setState({ wallets: [] }); // Xóa trong bộ nhớ (Zustand)
      
      // 3. Xóa toàn bộ Ngân sách
      await db.saveAllBudgets([]); // Xóa trong Database
      useBudgetStore.setState({ budgets: [] }); // Xóa trong bộ nhớ (Zustand)

      await db.saveAllLoans([]);
      useLoanStore.setState({ loans: [] });
      await db.saveAllMonthlyBills([]);
      useMonthlyBillStore.setState({ bills: [] });

      // 4. Reset lại danh mục về mặc định (nếu cần)
      // useTransactionStore.getState().resetCategories();

      // Tải lại giao diện
      await load();
      await loadWallets();
      await loadBudgets();
      await loadLoans();
      await loadMonthlyBills();

      toast.success("Đã xóa sạch toàn bộ dữ liệu!");
    } catch (error) {
      console.error(error);
      toast.error("Có lỗi xảy ra khi xóa dữ liệu!");
    }
  }

  return (
    <main className="min-h-screen bg-[hsl(var(--background))] px-3 py-4 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-4 pb-24">
        <h1 className="mb-4 text-3xl font-bold tracking-tight text-[hsl(var(--foreground))]">
          Cài đặt
        </h1>

        {/* Giao diện */}
        <section className="surface-card p-4 sm:p-5">
          <h2 className="mb-3 text-sm font-semibold text-[hsl(var(--foreground))]">
            Giao diện
          </h2>
          <label className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {theme === "dark" ? (
                <Moon size={18} className="text-[hsl(var(--primary-strong))]" />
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
                "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors",
                theme === "dark"
                  ? "bg-emerald-400"
                  : "bg-[hsl(var(--muted-foreground))]/40",
              ].join(" ")}
            >
              <span
                className={[
                  "inline-block h-6 w-6 transform rounded-full transition-transform",
                  "bg-white shadow-md ring-1 ring-black/10",
                  "dark:ring-white/20",
                  theme === "dark" ? "translate-x-[24px]" : "translate-x-[2px]",
                ].join(" ")}
              />
            </button>
          </label>
          <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">
            Dark mode tự động lưu, áp dụng cho toàn bộ app
          </p>
        </section>

        {/* Ví */}
        <section className="surface-card p-4 sm:p-5">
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
              className="soft-press min-h-11 rounded-xl bg-[hsl(var(--primary))] px-3 text-sm font-semibold text-[hsl(var(--primary-foreground))] shadow-sm hover:brightness-105"
            >
              + Thêm ví
            </button>
          </div>
          <div className="space-y-2">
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
                  className="soft-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[hsl(var(--primary-strong))] hover:bg-[hsl(var(--accent))]"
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
        <section className="surface-card p-4 sm:p-5">
          <CategoryManager />
        </section>

        {/* Dữ liệu */}
        <section className="surface-card p-4 sm:p-5">
          <h2 className="mb-3 text-sm font-semibold text-[hsl(var(--foreground))]">
            Dữ liệu
          </h2>
          <p className="mb-3 text-xs text-[hsl(var(--muted-foreground))]">
            {transactions.length} giao dịch đang lưu
          </p>
          <div className="space-y-2">
            <button
              onClick={() => {
                setCodeMode("export");
                setCodeModalOpen(true);
              }}
              type="button"
              className="soft-press flex min-h-12 w-full items-center gap-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-3 text-sm font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
            >
              <><Download size={17} className="text-[hsl(var(--primary-strong))]" /> Xuất mã Code (Sao lưu toàn bộ)</>
            </button>
            <button
              onClick={() => {
                setCodeMode("import");
                setCodeModalOpen(true);
              }}
              type="button"
              className="soft-press flex min-h-12 w-full items-center gap-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-3 text-sm font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
            >
              <><Upload size={17} className="text-[hsl(var(--primary-strong))]" /> Nhập mã Code (Khôi phục toàn bộ)</>
            </button>
            
            <button
              onClick={exportCSV}
              type="button"
              className="soft-press flex min-h-12 w-full items-center gap-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-3 text-sm font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
            >
              <><FileSpreadsheet size={17} className="text-[hsl(var(--primary-strong))]" /> Xuất CSV (Excel)</>
            </button>
            <button
              onClick={handleClearAll}
              type="button"
              className="soft-press min-h-12 w-full rounded-xl border border-red-300 bg-red-50 px-3 text-sm font-semibold !text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:!text-red-300 dark:hover:bg-red-950/60"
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

      {/* Modal Nhập/Xuất Mã Code */}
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
                  Copy đoạn mã dưới đây để sao lưu toàn bộ Giao dịch, Ví, Ngân sách và Danh mục.
                </p>
                <div className="relative">
                  <textarea
                    readOnly
                    value={generateCode()}
                    className="h-24 w-full resize-none rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2 text-[10px] font-mono text-[hsl(var(--foreground))]"
                  />
                  <button
                    onClick={handleCopy}
                    className="gradient-primary soft-press absolute bottom-2 right-2 flex min-h-10 items-center gap-1 rounded-xl px-3 py-1 text-xs font-semibold text-white hover:brightness-105"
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
                  <span className="font-semibold text-red-500">Lưu ý: Dữ liệu hiện tại sẽ bị ghi đè toàn bộ!</span>
                </p>
                <textarea
                  value={importCode}
                  onChange={(e) => setImportCode(e.target.value)}
                  placeholder="Dán mã code vào đây..."
                  className="h-24 w-full resize-none rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-3 text-[10px] font-mono text-[hsl(var(--foreground))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]/35"
                />
                <button
                  onClick={handleImport}
                  className="gradient-primary soft-press flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl py-2 text-sm font-semibold text-white hover:brightness-105"
                >
                  <ClipboardPaste size={16} />
                  Khôi phục toàn bộ
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
