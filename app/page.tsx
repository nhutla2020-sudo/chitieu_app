"use client";
import { clsx } from "clsx";
import { Camera, Plus, Wallet, Moon, Sun, RefreshCcw, TrendingUp, Eye, EyeOff } from "lucide-react";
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
  const [activeWalletId, setActiveWalletId] = useState<string | null>(null);
  const [hideWalletList, setHideWalletList] = useState(false);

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
  };

  if (loading) {
    return (
      <PullToRefresh onRefresh={handleRefresh}>
        <main className="min-h-screen bg-[hsl(var(--background))]">
          <div className="gradient-primary px-4 pb-16 pt-6">
            <div className="mx-auto max-w-2xl">
              <Skeleton className="mb-2 h-3 w-20 bg-white/60" />
              <Skeleton className="mb-4 h-8 w-40 bg-white/60" />
              <div className="flex gap-3">
                <Skeleton className="h-14 flex-1 bg-white/50" />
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
          <div className="gradient-primary px-4 pb-16 pt-6 text-[#243B53] relative rounded-b-[2.5rem]">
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

              {/* ✅ THẺ LẬT */}
              <div className="w-full mt-4 perspective-1000">
                <div
                  className={`flip-card h-[120px] w-full cursor-pointer transition-transform duration-500 ${
                    isFlipped ? "flipped" : ""
                  }`}
                  onClick={() => setIsFlipped(!isFlipped)}
                >
                  <div className="flip-card-inner shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-2xl">
                    
                    {/* MẶT TRƯỚC: TIẾT KIỆM */}
                    <div className="flip-card-front rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-950 border border-emerald-200 px-5 py-4 relative overflow-visible group">
                      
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
                          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-950 mb-1 tracking-wide uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.8)]"></span>
                            Tiết kiệm được
                            <RefreshCcw size={12} className="text-emerald-800 group-hover:rotate-180 transition-transform duration-500" />
                          </p>
                          <p className={clsx(
                            "text-3xl font-black tracking-tight drop-shadow-lg",
                            totalSavings > 0 ? "text-emerald-800" : "text-emerald-950"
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
                    <div className="flip-card-back rounded-2xl bg-gradient-to-br from-rose-100 to-red-100 text-rose-950 border border-rose-200 px-5 py-4 relative overflow-visible group">
                      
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
                          <p className="flex items-center gap-1.5 text-xs font-bold text-rose-950 mb-1 tracking-wide uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse"></span>
                            Đã tiêu
                            <RefreshCcw size={12} className="text-rose-800 group-hover:rotate-180 transition-transform duration-500" />
                          </p>
                          <p className="text-3xl font-bold tracking-tight text-rose-950">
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
          <div className="mx-auto -mt-10 max-w-2xl pb-1 space-y-3 px-3 relative z-10">
            {/* Ví */}
            <section className="relative space-y-2 overflow-hidden rounded-[22px] border border-[#8DB8F0]/20 bg-gradient-to-br from-white to-[#F0F5FA] p-3 shadow-[0_12px_28px_-24px_rgba(36,59,83,0.55)]">
              <header className="flex items-center justify-between gap-3 px-0.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold tracking-tight text-[#243B53] dark:text-[hsl(var(--foreground))]">Ví / tài khoản</h2>
                    <p className="mt-0.5 truncate text-xs text-[hsl(var(--muted-foreground))]">{wallets.length} ví</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setHideWalletList((hidden) => !hidden)}
                  aria-label={`${hideWalletList ? "Hiện" : "Ẩn"} danh sách ví`}
                  aria-expanded={!hideWalletList}
                  aria-controls="home-wallet-list"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#365B88] transition-colors hover:bg-[#8DB8F0]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8DB8F0] dark:text-[#B9D3F4]"
                >
                  {hideWalletList ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              </header>

              <div id="home-wallet-list" className={clsx(hideWalletList && "hidden", "no-scrollbar -mx-3 flex snap-x gap-2 overflow-x-auto px-3 pb-1")}>
                  {wallets.length > 0 ? wallets.map((wallet) => (
                    <div key={wallet.id} className="w-[min(42vw,160px)] max-w-[160px] shrink-0 snap-start">
                      <WalletCard
                        wallet={wallet}
                        transactions={transactions}
                        active={activeWalletId === wallet.id}
                        onSelect={() => setActiveWalletId(wallet.id)}
                        compact
                      />
                    </div>
                  )) : (
                    <p className="rounded-2xl border border-dashed border-[hsl(var(--border))] bg-white/80 px-4 py-4 text-xs text-[hsl(var(--muted-foreground))]">
                      Chưa có ví. Thêm ví trong phần Cài đặt.
                    </p>
                  )}
              </div>
            </section>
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
                className="w-full rounded-xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 text-sm text-[hsl(var(--muted-foreground))] transition-colors hover:border-[hsl(var(--primary))] hover:text-[hsl(var(--primary-strong))]"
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
      <div className="fixed right-4 z-40 flex flex-col gap-2" style={{ bottom: "calc(5.75rem + env(safe-area-inset-bottom))" }}>
        <button
          type="button"
          onClick={() => {
            setFormOpen(false);
            setOcrOpen(true);
          }}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F5C0AC] text-[#553B34] shadow-lg ring-1 ring-white/70 transition-transform hover:brightness-105 active:scale-95 dark:ring-slate-900/30"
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
          className="gradient-primary flex h-14 w-14 items-center justify-center rounded-full shadow-lg ring-1 ring-white/70 transition-transform hover:brightness-105 active:scale-95"
          aria-label="Thêm giao dịch"
        >
          <Plus size={24} strokeWidth={2.5} />
        </button>
      </div>
    </>
  );
}
