"use client";

import { Camera, Plus, Wallet, Moon, Sun, RefreshCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { MonthGrid } from "@/components/calendar/MonthGrid";
import { TransactionForm } from "@/components/transaction/TransactionForm";
import { DayDetailPanel } from "@/components/transaction/DayDetailPanel";
import { OcrUploader } from "@/components/ocr/OcrUploader";
import { OcrReviewModal } from "@/components/ocr/OcrReviewModal";
import { BudgetCard } from "@/components/budget/BudgetCard";
import { BudgetForm } from "@/components/budget/BudgetForm";
import { WalletCard } from "@/components/wallet/WalletCard";
import { useTransactionStore } from "@/lib/store/transactions";
import { useBudgetStore } from "@/lib/store/budget";
import { useWalletStore } from "@/lib/store/wallets";
import { calcWalletBalance } from "@/lib/wallets";
import { seedDemoData } from "@/lib/seed";
import { formatVND, toDateKey } from "@/lib/format";
import type { Transaction, TransactionInput } from "@/lib/types";
import type { PipelineResult } from "@/lib/ocr/pipeline";
import { Skeleton, CalendarSkeleton, CardSkeleton } from "@/components/ui/Skeleton";
import { toast } from "sonner";
import { PullToRefresh } from "@/components/ui/PullToRefresh";

export default function HomePage() {
  const transactions = useTransactionStore((s) => s.transactions);
  const selectedDate = useTransactionStore((s) => s.selectedDate);
  const selectDate = useTransactionStore((s) => s.selectDate);
  const load = useTransactionStore((s) => s.load);
  const add = useTransactionStore((s) => s.add);
  const update = useTransactionStore((s) => s.update);
  const remove = useTransactionStore((s) => s.remove);
  const loading = useTransactionStore((s) => s.loading);

  const wallets = useWalletStore((s) => s.wallets);
  const loadWallets = useWalletStore((s) => s.load);

  const budgets = useBudgetStore((s) => s.budgets);
  const loadBudgets = useBudgetStore((s) => s.load);
  const setBudget = useBudgetStore((s) => s.set);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [dark, setDark] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    if (saved === "dark") setDark(true);
  }, []);

  function toggleDarkFromHome() {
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

  const [formOpen, setFormOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [ocrResult, setOcrResult] = useState<PipelineResult | null>(null);
  const [ocrImage, setOcrImage] = useState<string | null>(null);
  const [ocrReviewOpen, setOcrReviewOpen] = useState(false);
  const [budgetFormOpen, setBudgetFormOpen] = useState(false);
  const [showWallets, setShowWallets] = useState(false);

  useEffect(() => {
    (async () => {
      await seedDemoData();
      await load();
      await loadWallets();
      await loadBudgets();
    })();
  }, [load, loadWallets, loadBudgets]);

  // Tính Tổng Thu và Tổng Chi của TẤT CẢ CÁC THÁNG
  const totalAllIncome = useMemo(() => {
    return transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const totalAllExpense = useMemo(() => {
    return transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  // Tính số tiền tiết kiệm (Thu - Chi)
  const totalSavings = totalAllIncome - totalAllExpense;

  const totalAssets = useMemo(
    () =>
      wallets.reduce(
        (sum, w) => sum + calcWalletBalance(w, transactions),
        0
      ),
    [wallets, transactions]
  );

  const currentMonthBudget = useMemo(() => {
    const ym = `${currentMonth.getFullYear()}-${String(
      currentMonth.getMonth() + 1
    ).padStart(2, "0")}`;
    return budgets.find((b) => b.monthYear === ym);
  }, [budgets, currentMonth]);

  const dayTxs = useMemo(
    () => transactions.filter((t) => t.date === selectedDate),
    [transactions, selectedDate]
  );

  async function handleSave(input: TransactionInput) {
    if (editingTx) {
      await update({
        ...editingTx,
        ...input,
        id: editingTx.id,
        createdAt: editingTx.createdAt,
      });
    } else {
      await add(input);
    }
  }

  async function handleOcrSave(input: TransactionInput, imageBase64: string) {
    await add(input, imageBase64 || undefined);
  }

  function openAdd() {
    setEditingTx(null);
    setFormOpen(true);
  }

  function openEdit(tx: Transaction) {
    setEditingTx(tx);
    setFormOpen(true);
  }

  function handleOcrResult(result: PipelineResult, imageBase64: string) {
    setOcrResult(result);
    setOcrImage(imageBase64);
    setOcrReviewOpen(true);
  }

  if (loading) {
    return (
      <PullToRefresh
        onRefresh={async () => {
          await Promise.all([load(), loadWallets(), loadBudgets()]);
          toast.success("Đã làm mới");
        }}
      >
        <main className="min-h-screen bg-[hsl(var(--background))]">
          <div className="gradient-primary px-4 pb-16 pt-6">
            <div className="mx-auto max-w-2xl">
              <Skeleton className="mb-2 h-3 w-20 bg-white/30" />
              <Skeleton className="mb-4 h-8 w-40 bg-white/30" />
              <div className="flex gap-3">
                <Skeleton className="h-14 flex-1 bg-white/20" />
              </div>
            </div>
          </div>
          <div className="mx-auto -mt-10 max-w-2xl space-y-3 px-3">
            <CardSkeleton />
            <CalendarSkeleton />
          </div>
        </main>
      </PullToRefresh>
    );
  }

  return (
    <>
      <PullToRefresh onRefresh={load}>
        <main className="min-h-screen bg-[hsl(var(--background))]">
          {/* Header gradient */}
          <div className="gradient-primary px-4 pb-16 pt-6 text-white">
            <div className="mx-auto max-w-2xl">
              <div className="mb-3 flex items-center gap-2">
                <img
                  src="/icons/web-app-manifest-192x192.png"
                  alt="Logo"
                  className="h-8 w-8 rounded-lg"
                />
                <h1 className="text-lg font-bold">Sổ Chi Tiêu</h1>
              </div>
              <div className="mb-1 flex items-center justify-between">
                <p className="text-xs opacity-80">Tổng tài sản</p>
                <button
                  type="button"
                  onClick={toggleDarkFromHome}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors"
                  aria-label="Đổi theme"
                >
                  {dark ? <Moon size={14} /> : <Sun size={14} />}
                </button>
              </div>
              <p className="mb-4 text-3xl font-bold tracking-tight">
                {formatVND(totalAssets)}
              </p>

              {/* ✅ THẺ LẬT: MẶT TRƯỚC TIẾT KIỆM - MẶT SAU ĐÃ TIÊU */}
              <div className="w-full">
                <div
                  className={`flip-card h-[80px] w-full cursor-pointer ${
                    isFlipped ? "flipped" : ""
                  }`}
                  onClick={() => setIsFlipped(!isFlipped)}
                >
                  <div className="flip-card-inner">
                    {/* MẶT TRƯỚC: TIẾT KIỆM */}
                    <div className="flip-card-front bg-white/15 backdrop-blur-sm border border-white/10 px-4 py-2">
                      <div className="flex w-full items-center justify-between">
                        <div className="flex flex-col text-left">
                          <p className="opacity-80 flex items-center gap-1 text-[11px] mb-0.5">
                            Tiết kiệm được <RefreshCcw size={10} className="opacity-60" />
                          </p>
                          <p className={`text-lg font-bold ${totalSavings >= 0 ? "text-green-300" : "text-red-300"}`}>
                            {totalSavings >= 0 ? "+" : ""}{formatVND(totalSavings)}
                          </p>
                        </div>
                        {/* ✅ ĐÃ GẮN LINK ẢNH HE0 ĐẤT */}
                        <img 
                          src="/images/piggy-bank.png" 
                          alt="Tiết kiệm" 
                          className="h-12 w-12 object-contain drop-shadow-md"
                        />
                      </div>
                    </div>

                    {/* MẶT SAU: ĐÃ TIÊU */}
                    <div className="flip-card-back bg-white/15 backdrop-blur-sm border border-white/10 px-4 py-2">
                      <div className="flex w-full items-center justify-between">
                        <div className="flex flex-col text-left">
                          <p className="opacity-80 flex items-center gap-1 text-[11px] mb-0.5">
                            Đã tiêu <RefreshCcw size={10} className="opacity-60" />
                          </p>
                          <p className="text-lg font-bold text-red-300">
                            -{formatVND(totalAllExpense)}
                          </p>
                        </div>
                        {/* ✅ ĐÃ GẮN LINK ẢNH TÚI TIỀN */}
                        <img 
                          src="https://cdn3d.iconscout.com/3d/premium/thumb/wallet-6639437-5546431.png" 
                          alt="Đã tiêu" 
                          className="h-12 w-12 object-contain drop-shadow-md"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Content kéo lên đè header */}
          <div className="mx-auto -mt-10 max-w-2xl pb-1 space-y-3 px-3">
            {/* Ví */}
            <div className="card p-3">
              <button
                type="button"
                onClick={() => setShowWallets((v) => !v)}
                className="flex w-full items-center justify-between"
              >
                <p className="text-xs font-semibold text-[hsl(var(--muted-foreground))]">
                  Ví ({wallets.length})
                </p>
                <span className="text-xs text-[hsl(var(--primary))]">
                  {showWallets ? "Ẩn" : "Xem"}
                </span>
              </button>
              
              {showWallets && (
                <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {wallets.map((w) => (
                    <div key={w.id} className="w-[150px] shrink-0">
                      <WalletCard
                        wallet={w}
                        transactions={transactions}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Ngân sách */}
            {currentMonthBudget ? (
              <BudgetCard
                limitAmount={currentMonthBudget.limitAmount}
                transactions={transactions}
                currentMonth={currentMonth}
                onEdit={() => setBudgetFormOpen(true)}
              />
            ) : (
              <button
                type="button"
                onClick={() => setBudgetFormOpen(true)}
                className="w-full rounded-xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 text-sm text-[hsl(var(--muted-foreground))] transition-colors hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary))]"
              >
                <span className="flex items-center justify-center gap-1">
                  <Wallet size={14} /> Đặt ngân sách cho tháng này
                </span>
              </button>
            )}

            {/* Lịch */}
            <MonthGrid
              currentMonth={currentMonth}
              transactions={transactions}
              selectedDate={selectedDate}
              onSelectDate={selectDate}
              onPrevMonth={() =>
                setCurrentMonth(
                  new Date(
                    currentMonth.getFullYear(),
                    currentMonth.getMonth() - 1,
                    1
                  )
                )
              }
              onNextMonth={() =>
                setCurrentMonth(
                  new Date(
                    currentMonth.getFullYear(),
                    currentMonth.getMonth() + 1,
                    1
                  )
                )
              }
              onToday={() => {
                const d = new Date();
                setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                selectDate(toDateKey(d));
              }}
            />

            {selectedDate && (
              <div className="card p-4 mb-6">
                <DayDetailPanel
                  date={selectedDate}
                  transactions={dayTxs}
                  onAdd={openAdd}
                  onEdit={openEdit}
                  onDelete={remove}  
                />
              </div>
            )}
          </div>

          <TransactionForm
          open={formOpen}
          onClose={() => setFormOpen(false)}
          onSave={handleSave}
          initial={editingTx}
          defaultDate={selectedDate ?? undefined}   // ✅ đổi null -> undefined
        />

          <OcrUploader
            open={ocrOpen}
            onClose={() => setOcrOpen(false)}
            onResult={handleOcrResult}
          />

          <OcrReviewModal
            open={ocrReviewOpen}
            result={ocrResult?.result ?? null}
            imageBase64={ocrImage}
            onClose={() => setOcrReviewOpen(false)}
            onSave={handleOcrSave}
          />

          <BudgetForm
            open={budgetFormOpen}
            currentMonth={currentMonth}
            currentLimit={currentMonthBudget?.limitAmount ?? 0}
            onClose={() => setBudgetFormOpen(false)}
            onSave={async (limit) => {
              const ym = `${currentMonth.getFullYear()}-${String(
                currentMonth.getMonth() + 1
              ).padStart(2, "0")}`;
              await setBudget(ym, limit);
            }}
          />
        </main>
      </PullToRefresh>
      
      {/* FAB group */}
      <div className="fixed bottom-24 right-4 z-40 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => {
            setFormOpen(false);
            setOcrOpen(true);
          }}
          className="flex h-[3.25rem] w-[3.25rem] items-center justify-center rounded-full bg-white text-[hsl(var(--primary))] shadow-lg ring-1 ring-[hsl(var(--border))] hover:opacity-90 dark:bg-[hsl(var(--card))] transition-transform active:scale-95"
          aria-label="Quét ảnh"
        >
          <Camera size={22} />
        </button>
        <button
          type="button"
          onClick={() => {
            setOcrOpen(false);
            openAdd();
          }}
          className="gradient-primary flex h-[3.25rem] w-[3.25rem] items-center justify-center rounded-full text-white shadow-lg hover:opacity-90 transition-transform active:scale-95"
          aria-label="Thêm giao dịch"
        >
          <Plus size={24} strokeWidth={2.5} />
        </button>
      </div>
    </>
  );
}