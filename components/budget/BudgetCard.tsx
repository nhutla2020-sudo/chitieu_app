"use client";

import { AlertTriangle } from "lucide-react";
import { useMemo } from "react";
import { formatVND } from "@/lib/format";
import { calcBudgetStatus, type BudgetStatus } from "@/lib/budget";
import type { Transaction } from "@/lib/types";

interface Props {
  limitAmount: number;
  transactions: Transaction[];
  currentMonth: Date;
  onEdit: () => void;
}

export function BudgetCard({
  limitAmount,
  transactions,
  currentMonth,
  onEdit,
}: Props) {
  const status: BudgetStatus = useMemo(() => {
    const ym = `${currentMonth.getFullYear()}-${String(
      currentMonth.getMonth() + 1
    ).padStart(2, "0")}`;
    const todayStr = new Date().toISOString().slice(0, 10);

    let monthlyExpense = 0;
    let todayExpense = 0;
    for (const t of transactions) {
      if (t.type !== "expense") continue;
      if (t.date.startsWith(ym)) monthlyExpense += t.amount;
      if (t.date === todayStr) todayExpense += t.amount;
    }

    return calcBudgetStatus(
      limitAmount,
      monthlyExpense,
      todayExpense,
      new Date()
    );
  }, [limitAmount, transactions, currentMonth]);

  const statusColor = {
    safe: "text-green-600",
    warning: "text-yellow-600",
    danger: "text-[#8A5545]",
    over: "text-red-600",
  }[status.status];

  const statusBg = {
    safe: "bg-green-500",
    warning: "bg-yellow-500",
    danger: "bg-[#F5C0AC]",
    over: "bg-red-500",
  }[status.status];

  const percent = Math.min(100, status.percentUsed);

  return (
    <div className="surface-card p-4 sm:p-5">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs text-[hsl(var(--muted-foreground))]">
          Ngân sách tháng
        </p>
        <button
          onClick={onEdit}
          type="button"
          className="soft-press flex min-h-10 items-center rounded-xl px-3 text-sm font-semibold text-[hsl(var(--primary-strong))] hover:bg-[hsl(var(--accent))]"
        >
          Sửa
        </button>
      </div>

      {/* Thanh tiến độ */}
      <div className="mb-2">
        <div className="mb-1 flex items-baseline justify-between">
          <span className={"text-lg font-bold " + statusColor}>
            {formatVND(status.spent)}
          </span>
          <span className="text-xs text-[hsl(var(--muted-foreground))]">
            / {formatVND(status.limit)}
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-[hsl(var(--muted))]">
          <div
            className={"h-full rounded-full transition-all duration-500 " + statusBg}
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-1 text-[10px] text-[hsl(var(--muted-foreground))]">
          Đã dùng {status.percentUsed.toFixed(0)}%
        </p>
      </div>

      {/* Hạn mức ngày */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[hsl(var(--muted))] p-3 text-xs">
        <div>
          <p className="text-[hsl(var(--muted-foreground))]">Còn lại</p>
          <p className={"font-semibold " + statusColor}>
            {formatVND(status.remaining)}
          </p>
        </div>
        <div>
          <p className="text-[hsl(var(--muted-foreground))]">
            Hạn mức/ngày ({status.daysLeft} ngày)
          </p>
          <p className={"font-semibold " + statusColor}>
            {formatVND(status.dailyLimit)}
          </p>
        </div>
      </div>

      {/* Cảnh báo hôm nay */}
      {status.spentToday > 0 && (
        <div className="mt-2 text-[10px]">
          <p className="text-[hsl(var(--muted-foreground))]">
            Hôm nay đã chi: {formatVND(status.spentToday)}
            {status.dailyRemaining >= 0 ? (
              <span className="text-green-600">
                {" "}· còn {formatVND(status.dailyRemaining)}
              </span>
            ) : (
              <span className="text-red-600">
                {" "}· vượt {formatVND(Math.abs(status.dailyRemaining))}
              </span>
            )}
          </p>
        </div>
      )}

      {status.status === "over" && (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            <span className="flex items-center gap-1">
            <AlertTriangle size={12} /> Đã vượt ngân sách tháng!
            </span>
        </p>
      )}
    </div>
  );
}
