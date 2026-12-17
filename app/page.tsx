"use client";
import { clsx } from "clsx";
import { Camera, Plus, Wallet, Moon, Sun, RefreshCcw, TrendingUp } from "lucide-react";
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

  const totalAssets = useMemo(() => {
    // 1. Tính tổng số dư ban đầu của tất cả các ví
    const initialBalance = wallets.reduce((sum, w) => sum + (w.initialBalance || 0), 0);
    
    // 2. Cộng tất cả Thu nhập và trừ tất cả Chi tiêu
    let income = 0;
    let expense = 0;
    transactions.forEach((t) => {
      if (t.type === "income") income += t.amount;
      else if (t.type === "expense") expense += t.amount;
    });

    return initialBalance + income - expense;
  }, [wallets, transactions]);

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

  // ✅ Hàm làm mới toàn bộ dữ liệu (dùng cho PullToRefresh)
  const handleRefresh = async () => {
    await load();
    await loadWallets();
    await loadBudgets();
    toast.success("Đã làm mới dữ liệu");
  };

  if (loading) {
    return (
      <PullToRefresh onRefresh={handleRefresh}>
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
      {/* ✅ Sửa lỗi: Truyền handleRefresh vào thay vì load */}
      <PullToRefresh onRefresh={handleRefresh}>
        <main className="min-h-screen bg-[hsl(var(--background))]">
          {/* Header gradient */}
          <div className="gradient-primary relative overflow-hidden rounded-b-[2.75rem] px-4 pb-16 pt-6 text-white shadow-[0_22px_55px_-28px_rgba(8,36,75,0.72)]">
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full border border-white/10 bg-white/[0.04] blur-sm" />
            <div className="mx-auto max-w-2xl">
              <div className="mb-3 flex items-center gap-2">
                <img
                  src="/icons/web-app-manifest-192x192.png"
                  alt="Logo"
                  className="h-8 w-8 rounded-lg"
                />
                <h1 className="text-lg font-bold tracking-tight">Sổ Chi Tiêu</h1>
              </div>
              <div className="mb-1 flex items-center justify-between">
                <p className="text-xs opacity-80">Tổng tài sản</p>
                <button
                  type="button"
                  onClick={toggleDarkFromHome}
                  className="soft-press flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 backdrop-blur-sm hover:bg-white/20"
                  aria-label="Đổi theme"
                >
                  {dark ? <Moon size={14} /> : <Sun size={14} />}
                </button>
              </div>
              <p className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
                {formatVND(totalAssets)}
              </p>

              {/* ✅ THẺ LẬT */}
              <div className="mt-5 w-full perspective-1000">
                <div
                  className={`flip-card h-[120px] w-full cursor-pointer transition-transform duration-500 ${
                    isFlipped ? "flipped" : ""
                  }`}
                  onClick={() => setIsFlipped(!isFlipped)}
                >
                  <div className="flip-card-inner rounded-[1.5rem] shadow-[0_18px_42px_rgba(4,20,45,0.26)]">
                    
                    {/* MẶT TRƯỚC: TIẾT KIỆM */}
                    <div className="flip-card-front group relative overflow-visible rounded-[1.5rem] border border-white/20 bg-gradient-to-br from-[#1b5282] via-[#126c78] to-[#0c756c] px-5 py-4">
                      
                      <div className="absolute inset-0 opacity-10 pointer-events-none">
                        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                          <defs>
                            <pattern id="pattern-circles" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                              <circle cx="2" cy="2" r="1.5" fill="currentColor" className="text-white"></circle>
                            </pattern>
                          </defs>
                          <rect x="0" y="0" width="100%" height="100%" fill="url(#pattern-circles)"></rect>
                        </svg>
                      </div>

                      <Wallet className="absolute -left-4 -top-4 w-24 h-24 text-white/5 rotate-12 pointer-events-none" />
                      <TrendingUp className="absolute right-1/2 bottom-0 w-16 h-16 text-white/5 pointer-events-none" />
                      <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/10 to-transparent rounded-t-2xl pointer-events-none"></div>
                      
                      <div className="flex w-full h-full items-center justify-between relative z-10">
                        <div className="flex flex-col text-left">
                          <p className="flex items-center gap-1.5 text-xs font-bold text-white mb-1 tracking-wide uppercase drop-shadow-md">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.8)]"></span>
                            Tiết kiệm được
                            <RefreshCcw size={12} className="text-white group-hover:rotate-180 transition-transform duration-500" />
                          </p>
                          <p className={clsx(
                            "text-3xl font-black tracking-tight drop-shadow-lg",
                            totalSavings > 0 ? "text-green-300" : "text-white"
                          )}>
                            {totalSavings > 0 
                              ? `+${formatVND(totalSavings)}` 
                              : formatVND(0)
                            }
                          </p>
                        </div>
                        
                        <img
                          src="/images/piggy-bank.png"
                          alt="Tiết kiệm"
                          className="absolute -right-4 -bottom-6 h-[168px] w-[168px] object-contain drop-shadow-2xl z-20 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                        />
                      </div>
                    </div>

                    {/* MẶT SAU: ĐÃ TIÊU */}
                    <div className="flip-card-back group relative overflow-visible rounded-[1.5rem] border border-white/20 bg-gradient-to-br from-[#173d72] via-[#1d4775] to-[#263c63] px-5 py-4">
                      
                      <div className="absolute inset-0 opacity-10 pointer-events-none">
                        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                          <defs>
                            <pattern id="pattern-circles-2" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                              <circle cx="2" cy="2" r="1.5" fill="currentColor" className="text-white"></circle>
                            </pattern>
                          </defs>
                          <rect x="0" y="0" width="100%" height="100%" fill="url(#pattern-circles-2)"></rect>
                        </svg>
                      </div>

                      <Camera className="absolute -right-4 -bottom-4 w-24 h-24 text-white/5 -rotate-12 pointer-events-none" />
                      <Wallet className="absolute left-0 top-0 w-16 h-16 text-white/5 pointer-events-none" />
                      <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/10 to-transparent rounded-t-2xl pointer-events-none"></div>

                      <div className="flex w-full h-full items-center justify-between relative z-10">
                        <div className="flex flex-col text-left">
                          <p className="flex items-center gap-1.5 text-xs font-bold text-white mb-1 tracking-wide uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse"></span>
                            Đã tiêu
                            <RefreshCcw size={12} className="text-white/80 group-hover:rotate-180 transition-transform duration-500" />
                          </p>
                          <p className="text-3xl font-bold tracking-tight text-white drop-shadow-sm">
                            {totalAllExpense > 0
                              ? `-${formatVND(totalAllExpense)}`
                              : formatVND(0)}
                          </p>
                        </div>
                        
                        <img
                          src="/images/wallet-bank.png"
                          alt="Đã tiêu"
                          className="absolute -right-4 -bottom-4 h-[164px] w-[164px] object-contain drop-shadow-2xl z-20 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6"
                        />
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Content kéo lên đè header */}
          <div className="relative z-10 mx-auto -mt-10 max-w-2xl space-y-4 px-3 pb-1">
            {/* Ví */}
            <div className="card p-3">
              <button
                type="button"
                onClick={() => setShowWallets((v) => !v)}
                className="soft-press flex min-h-11 w-full items-center justify-between rounded-xl px-1"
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
                      <WalletCard wallet={w} transactions={transactions} />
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
                className="soft-press w-full rounded-[1.5rem] border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 text-sm font-semibold text-[hsl(var(--primary))] shadow-sm transition-colors hover:border-[hsl(var(--primary))] hover:bg-[hsl(var(--accent))]"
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
                setCurrentMonth(
                  new Date(d.getFullYear(), d.getMonth(), 1)
                );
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
            defaultDate={selectedDate ?? undefined}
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
      <div className="fixed bottom-24 right-4 z-40 flex flex-col gap-3">
        <button
          type="button"
          onClick={() => {
            setFormOpen(false);
            setOcrOpen(true);
          }}
          className="soft-press flex h-12 w-12 items-center justify-center rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--primary))] shadow-lg hover:shadow-xl"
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
          className="gradient-primary soft-press flex h-14 w-14 items-center justify-center rounded-full text-white shadow-[0_14px_30px_-8px_rgba(12,42,83,0.62)] hover:brightness-110"
          aria-label="Thêm giao dịch"
        >
          <Plus size={24} strokeWidth={2.5} />
        </button>
      </div>
    </>
  );
}
