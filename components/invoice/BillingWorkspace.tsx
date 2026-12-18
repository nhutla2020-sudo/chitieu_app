"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  HandCoins,
  PenLine,
  Pencil,
  Plus,
  ReceiptText,
  Trash2,
} from "lucide-react";
import { LoanForm } from "@/components/loan/LoanForm";
import { LoadingSpinner } from "@/components/ui/LoadingOverlay";
import { MonthlyBillForm } from "@/components/invoice/MonthlyBillForm";
import { formatDateVN, formatVND } from "@/lib/format";
import { useLoanStore } from "@/lib/store/loans";
import { useMonthlyBillStore } from "@/lib/store/monthlyBills";
import type { LoanRecord, MonthlyBill } from "@/lib/types";

type BillingMode = "bills" | "loans";

interface BillingWorkspaceProps {
  initialMode: BillingMode;
}

function currentMonthKey(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function BillingWorkspace({ initialMode }: BillingWorkspaceProps) {
  const bills = useMonthlyBillStore((state) => state.bills);
  const billsLoading = useMonthlyBillStore((state) => state.loading);
  const loadBills = useMonthlyBillStore((state) => state.load);
  const addBill = useMonthlyBillStore((state) => state.add);
  const updateBill = useMonthlyBillStore((state) => state.update);
  const removeBill = useMonthlyBillStore((state) => state.remove);

  const loans = useLoanStore((state) => state.loans);
  const loansLoading = useLoanStore((state) => state.loading);
  const loadLoans = useLoanStore((state) => state.load);
  const addLoan = useLoanStore((state) => state.add);
  const updateLoan = useLoanStore((state) => state.update);
  const removeLoan = useLoanStore((state) => state.remove);

  const [mode, setMode] = useState<BillingMode>(initialMode);
  const [billFormOpen, setBillFormOpen] = useState(false);
  const [loanFormOpen, setLoanFormOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<MonthlyBill | null>(null);
  const [editingLoan, setEditingLoan] = useState<LoanRecord | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    void loadBills();
    void loadLoans();
  }, [loadBills, loadLoans]);

  const sortedBills = useMemo(
    () => [...bills].sort((a, b) => b.month.localeCompare(a.month) || b.createdAt.localeCompare(a.createdAt)),
    [bills]
  );
  const sortedLoans = useMemo(
    () => [...loans].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [loans]
  );

  const monthKey = currentMonthKey();
  const billsThisMonth = useMemo(
    () => bills.filter((bill) => bill.month === monthKey),
    [bills, monthKey]
  );
  const openLoans = useMemo(() => loans.filter((loan) => loan.status === "open"), [loans]);
  const lentTotal = openLoans
    .filter((loan) => loan.direction === "lent")
    .reduce((sum, loan) => sum + loan.amount, 0);
  const borrowedTotal = openLoans
    .filter((loan) => loan.direction === "borrowed")
    .reduce((sum, loan) => sum + loan.amount, 0);

  async function saveBill(value: Omit<MonthlyBill, "id" | "createdAt"> | MonthlyBill) {
    if ("id" in value) await updateBill(value);
    else await addBill(value);
  }

  async function saveLoan(value: Omit<LoanRecord, "id" | "createdAt"> | LoanRecord) {
    if ("id" in value) await updateLoan(value);
    else await addLoan(value);
  }

  function openNewBill() {
    setEditingBill(null);
    setBillFormOpen(true);
  }

  function openNewLoan() {
    setEditingLoan(null);
    setLoanFormOpen(true);
  }

  return (
    <main className="min-h-screen bg-[hsl(var(--background))] px-3 py-5 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-5 pb-32">
        <header className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">Tài chính định kỳ</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[hsl(var(--foreground))] sm:text-3xl">Hóa Đơn &amp; Đăng Ký</h1>
            <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">Quản lý các khoản chi cố định &amp; đăng ký hàng tháng</p>
          </div>
          <button
            type="button"
            onClick={mode === "bills" ? openNewBill : openNewLoan}
            className="gradient-primary soft-press flex min-h-12 shrink-0 items-center gap-1.5 rounded-2xl px-4 text-sm font-semibold text-white shadow-lg shadow-blue-950/10 hover:brightness-105"
          >
            <Plus size={17} /> Thêm
          </button>
        </header>

        <div role="tablist" aria-label="Chọn nội dung hóa đơn" className="grid grid-cols-2 rounded-[1.35rem] border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/80 p-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "bills"}
            onClick={() => setMode("bills")}
            className={`soft-press flex min-h-12 items-center justify-center gap-2 rounded-[1rem] px-2 text-sm transition-colors ${mode === "bills" ? "bg-[hsl(var(--card))] font-bold text-[hsl(var(--primary-strong))] shadow-md" : "font-medium text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"}`}
          >
            <Clock3 size={17} aria-hidden="true" />
            <span>Hóa đơn định kỳ</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "loans"}
            onClick={() => setMode("loans")}
            className={`soft-press flex min-h-12 items-center justify-center gap-2 rounded-[1rem] px-2 text-sm transition-colors ${mode === "loans" ? "bg-[hsl(var(--card))] font-bold text-[hsl(var(--primary-strong))] shadow-md" : "font-medium text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"}`}
          >
            <PenLine size={17} aria-hidden="true" />
            <span>Sổ ghi nợ</span>
          </button>
        </div>

        {mode === "bills" ? (
          <>
            <section className="grid grid-cols-2 gap-2">
              <div className="surface-card border-rose-200/80 bg-gradient-to-br from-rose-50/80 to-[hsl(var(--card))] p-4 dark:border-rose-900/50 dark:from-rose-950/20">
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Hóa đơn tháng này</p>
                <p className="mt-1 text-lg font-bold text-[hsl(var(--foreground))]">{billsThisMonth.length}</p>
              </div>
              <div className="surface-card border-emerald-200/80 bg-gradient-to-br from-emerald-50/80 to-[hsl(var(--card))] p-4 dark:border-emerald-900/50 dark:from-emerald-950/20">
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Tổng tháng này</p>
                <p className="mt-1 truncate text-lg font-bold text-rose-600 dark:text-rose-300">{formatVND(billsThisMonth.reduce((sum, bill) => sum + bill.total, 0))}</p>
              </div>
            </section>

            {billsLoading ? (
              <LoadingSpinner label="Đang tải hóa đơn..." className="justify-center py-10 text-sm" />
            ) : sortedBills.length === 0 ? (
              <section className="rounded-2xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card))] px-5 py-10 text-center">
                <ReceiptText size={28} className="mx-auto mb-3 text-[hsl(var(--primary-strong))]" />
                <h2 className="font-semibold text-[hsl(var(--foreground))]">Chưa có hóa đơn</h2>
                <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">Thêm hóa đơn định kỳ và theo dõi tổng tiền từng tháng.</p>
              </section>
            ) : (
              <ul className="space-y-2">
                {sortedBills.map((bill) => (
                  <li key={bill.id} className="surface-card p-4 transition-shadow hover:shadow-lg">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]">
                        <ReceiptText size={19} />
                      </div>
                      <button type="button" onClick={() => { setEditingBill(bill); setBillFormOpen(true); }} className="min-w-0 flex-1 text-left">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[hsl(var(--foreground))]">{bill.title}</p>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[hsl(var(--muted-foreground))]">
                              <CalendarDays size={12} /> Tháng {bill.month.slice(5, 7)}/{bill.month.slice(0, 4)} · ngày {bill.paymentDay ?? "--"} hàng tháng
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-bold text-rose-600 dark:text-rose-300">{formatVND(bill.total)}</span>
                        </div>
                        {bill.note && <p className="mt-2 truncate text-xs text-[hsl(var(--muted-foreground))]">{bill.note}</p>}
                      </button>
                      <div className="flex shrink-0 flex-col gap-1">
                        <button type="button" onClick={() => { setEditingBill(bill); setBillFormOpen(true); }} aria-label="Sửa hóa đơn" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><Pencil size={15} /></button>
                        <button type="button" onClick={() => { if (confirm("Xóa hóa đơn này?")) void removeBill(bill.id); }} aria-label="Xóa hóa đơn" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"><Trash2 size={15} /></button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <>
            <section className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3 shadow-sm">
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Đang cho mượn</p>
                <p className="mt-1 truncate text-lg font-bold text-[#8A5545] dark:text-[#F5C0AC]">{formatVND(lentTotal)}</p>
              </div>
              <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3 shadow-sm">
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Đang đi mượn</p>
                <p className="mt-1 truncate text-lg font-bold text-[#8A5545] dark:text-[#F5C0AC]">{formatVND(borrowedTotal)}</p>
              </div>
            </section>

            {loansLoading ? (
              <LoadingSpinner label="Đang tải sổ ghi nợ..." className="justify-center py-10 text-sm" />
            ) : sortedLoans.length === 0 ? (
              <section className="rounded-2xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card))] px-5 py-10 text-center">
                <HandCoins size={28} className="mx-auto mb-3 text-[hsl(var(--primary-strong))]" />
                <h2 className="font-semibold text-[hsl(var(--foreground))]">Chưa có khoản ghi nợ</h2>
                <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">Ghi lại khoản cho mượn hoặc đi mượn để tiện theo dõi.</p>
              </section>
            ) : (
              <ul className="space-y-2">
                {sortedLoans.map((loan) => {
                  const lending = loan.direction === "lent";
                  return (
                      <li key={loan.id} className="surface-card p-4 transition-shadow hover:shadow-lg">
                      <div className="flex items-start gap-3">
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${lending ? "bg-[#F5C0AC]/25 text-[#8A5545] dark:bg-[#F5C0AC]/10 dark:text-[#F5C0AC]" : "bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200"}`}>
                          {lending ? <ArrowUpRight size={20} /> : <ArrowDownLeft size={20} />}
                        </div>
                        <button type="button" onClick={() => { setEditingLoan(loan); setLoanFormOpen(true); }} className="min-w-0 flex-1 text-left">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[hsl(var(--foreground))]">{loan.person}</p>
                              <p className="text-xs text-[hsl(var(--muted-foreground))]">{lending ? "Cho mượn" : "Đi mượn"} · {formatDateVN(loan.date)}</p>
                            </div>
                            <span className={`shrink-0 text-sm font-bold ${lending ? "text-[#8A5545] dark:text-[#F5C0AC]" : "text-blue-800 dark:text-blue-200"}`}>{formatVND(loan.amount)}</span>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[hsl(var(--muted-foreground))]">
                            {loan.dueDate && <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> Hạn {formatDateVN(loan.dueDate)}</span>}
                            <span className={`rounded-full px-2 py-0.5 ${loan.status === "settled" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"}`}>{loan.status === "settled" ? "Đã tất toán" : "Chưa tất toán"}</span>
                          </div>
                          {loan.note && <p className="mt-1 truncate text-xs text-[hsl(var(--muted-foreground))]">{loan.note}</p>}
                        </button>
                        <div className="flex shrink-0 flex-col gap-1">
                          <button type="button" onClick={() => { setEditingLoan(loan); setLoanFormOpen(true); }} aria-label="Sửa khoản ghi nợ" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><Pencil size={15} /></button>
                          <button type="button" onClick={() => { if (confirm("Xóa khoản ghi nợ này?")) void removeLoan(loan.id); }} aria-label="Xóa khoản ghi nợ" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"><Trash2 size={15} /></button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>

      <MonthlyBillForm open={billFormOpen} onClose={() => setBillFormOpen(false)} onSave={saveBill} initial={editingBill} />
      <LoanForm open={loanFormOpen} onClose={() => setLoanFormOpen(false)} onSave={saveLoan} initial={editingLoan} />
    </main>
  );
}
