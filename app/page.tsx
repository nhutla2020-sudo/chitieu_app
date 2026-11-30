"use client";

import { useEffect, useMemo, useState } from "react";
import { MonthGrid } from "@/components/calendar/MonthGrid";
import { TransactionForm } from "@/components/transaction/TransactionForm";
import { DayDetailPanel } from "@/components/transaction/DayDetailPanel";
import { OcrUploader } from "@/components/ocr/OcrUploader";
import { OcrReviewModal } from "@/components/ocr/OcrReviewModal";
import { useTransactionStore } from "@/lib/store/transactions";
import { seedDemoData } from "@/lib/seed";
import { formatVND, toDateKey } from "@/lib/format";
import type {
  Transaction,
  TransactionInput,
} from "@/lib/types";
import type { PipelineResult } from "@/lib/ocr/pipeline";

export default function HomePage() {
  const transactions = useTransactionStore((s) => s.transactions);
  const selectedDate = useTransactionStore((s) => s.selectedDate);
  const selectDate = useTransactionStore((s) => s.selectDate);
  const load = useTransactionStore((s) => s.load);
  const add = useTransactionStore((s) => s.add);
  const update = useTransactionStore((s) => s.update);
  const remove = useTransactionStore((s) => s.remove);
  const loading = useTransactionStore((s) => s.loading);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [ocrResult, setOcrResult] = useState<PipelineResult | null>(null);
  const [ocrImage, setOcrImage] = useState<string | null>(null);
  const [ocrReviewOpen, setOcrReviewOpen] = useState(false);

  useEffect(() => {
    (async () => {
      await seedDemoData();
      await load();
    })();
  }, [load]);

  const monthTotals = useMemo(() => {
    const ym = `${currentMonth.getFullYear()}-${String(
      currentMonth.getMonth() + 1
    ).padStart(2, "0")}`;
    let income = 0;
    let expense = 0;
    for (const t of transactions) {
      if (!t.date.startsWith(ym)) continue;
      if (t.type === "income") income += t.amount;
      else if (t.type === "expense") expense += t.amount;
    }
    return { income, expense, balance: income - expense };
  }, [transactions, currentMonth]);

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

  async function handleOcrSave(
    input: TransactionInput,
    imageBase64: string
  ) {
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
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-[hsl(var(--muted-foreground))]">Đang tải…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[hsl(var(--background))] px-3 py-4 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-[hsl(var(--primary))]">
            Chi Tiêu
          </h1>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            Quản lý chi tiêu bằng lịch
          </p>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3">
            <p className="text-xs text-[hsl(var(--muted-foreground))]">Thu</p>
            <p className="text-sm font-semibold text-green-600 sm:text-base">
              +{formatVND(monthTotals.income)}
            </p>
          </div>
          <div className="rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3">
            <p className="text-xs text-[hsl(var(--muted-foreground))]">Chi</p>
            <p className="text-sm font-semibold text-red-600 sm:text-base">
              -{formatVND(monthTotals.expense)}
            </p>
          </div>
          <div className="rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3">
            <p className="text-xs text-[hsl(var(--muted-foreground))]">Số dư</p>
            <p
              className={[
                "text-sm font-semibold sm:text-base",
                monthTotals.balance >= 0 ? "text-green-600" : "text-red-600",
              ].join(" ")}
            >
              {formatVND(monthTotals.balance)}
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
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

          <aside className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 shadow-sm">
            <DayDetailPanel
              date={selectedDate}
              transactions={dayTxs}
              onAdd={openAdd}
              onEdit={openEdit}
              onDelete={remove}
            />
          </aside>
        </div>
      </div>

      {/* FAB OCR */}
      <button
        type="button"
        onClick={() => setOcrOpen(true)}
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[hsl(var(--primary))] text-2xl text-white shadow-lg hover:opacity-90"
        aria-label="Quét ảnh chụp màn hình"
      >
        📷
      </button>

      <TransactionForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
        initial={editingTx}
        defaultDate={selectedDate}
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
    </main>
  );
}