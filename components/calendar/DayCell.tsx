"use client";

import { clsx } from "clsx";
import type { Transaction } from "@/lib/types";

interface DayCellProps {
  date: string;
  transactions: Transaction[];
  isToday: boolean;
  isSelected: boolean;
  isCurrentMonth: boolean;
  onClick: () => void;
  maxExpenseInMonth: number; // ✅ Nhận mức chi cao nhất
  maxIncomeInMonth: number;  // ✅ Nhận mức thu cao nhất
}

function formatShortCurrency(amount: number): string {
  if (amount >= 1000000) return (amount / 1000000).toFixed(1).replace(".0", "") + "M";
  if (amount >= 1000) return (amount / 1000).toFixed(0) + "k";
  return amount.toString();
}

export function DayCell({
  date,
  transactions,
  isToday,
  isSelected,
  isCurrentMonth,
  onClick,
  maxExpenseInMonth,
  maxIncomeInMonth,
}: DayCellProps) {
  if (!date) return <div className="w-full aspect-square" />;

  const dayNumber = parseInt(date.split("-")[2], 10);

  const totalIncome = transactions.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);

  const hasTransactions = transactions.length > 0;
  const thumbnail = transactions.find((t) => t.imageBase64)?.imageBase64;
  const netAmount = totalIncome - totalExpense;

  let displayAmount = "";
  let bgColor = "bg-[hsl(var(--card))]";
  let amountTextColor = "";

  if (hasTransactions) {
    if (netAmount > 0) {
      // ✅ NGÀY CÓ LÃI (THU > CHI): TÍNH ĐỘ ĐẬM NHẠT CHO MÀU XANH
      displayAmount = `+${formatShortCurrency(netAmount)}`;
      
      const percent = maxIncomeInMonth > 0 ? (totalIncome / maxIncomeInMonth) : 0;
      
      if (percent < 0.3) {
        bgColor = "bg-emerald-50/80 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/50";
        amountTextColor = "text-emerald-700 dark:text-emerald-300";
      } else if (percent < 0.7) {
        bgColor = "bg-emerald-100/80 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800";
        amountTextColor = "text-emerald-800 dark:text-emerald-200";
      } else {
        bgColor = "bg-emerald-200/80 dark:bg-emerald-900/50 border-emerald-300 dark:border-emerald-700";
        amountTextColor = "text-emerald-900 dark:text-emerald-100";
      }

    } else if (netAmount < 0) {
      // ✅ NGÀY CHI TIÊU (CHI > THU): TÍNH ĐỘ ĐẬM NHẠT CHO MÀU ĐỎ
      displayAmount = `-${formatShortCurrency(Math.abs(netAmount))}`;
      
      const percent = maxExpenseInMonth > 0 ? (totalExpense / maxExpenseInMonth) : 0;
      
      if (percent < 0.3) {
        bgColor = "bg-rose-50/80 dark:bg-rose-950/20 border-rose-100 dark:border-rose-900/50";
        amountTextColor = "text-rose-700 dark:text-rose-300";
      } else if (percent < 0.7) {
        bgColor = "bg-rose-100/80 dark:bg-rose-900/30 border-rose-200 dark:border-rose-800";
        amountTextColor = "text-rose-800 dark:text-rose-200";
      } else {
        bgColor = "bg-rose-200/80 dark:bg-rose-900/50 border-rose-300 dark:border-rose-700";
        amountTextColor = "text-rose-900 dark:text-rose-100";
      }
    } else {
      // Hòa vốn
      displayAmount = `0`;
      bgColor = "bg-blue-50 dark:bg-blue-950/30 border-blue-100 dark:border-blue-900/60";
      amountTextColor = "text-blue-900 dark:text-blue-200";
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      aria-label={`${date}${hasTransactions ? `, ${transactions.length} giao dịch` : ", chưa có giao dịch"}`}
      className={clsx(
        "soft-press relative flex aspect-square w-full flex-col cursor-pointer select-none overflow-hidden rounded-2xl border text-left transition-colors duration-200",
        !thumbnail ? bgColor : "border-black/5 dark:border-white/5",
        !isCurrentMonth && "opacity-45",
        isSelected && "ring-2 ring-[hsl(var(--primary))] ring-offset-2 ring-offset-[hsl(var(--background))]"
      )}
    >
      {thumbnail && (
        <>
          <img src={thumbnail} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        </>
      )}

      {transactions.length > 1 && (
        <span className={clsx(
          "absolute top-1 right-1 z-50 text-[8px] font-black leading-none",
          thumbnail ? "text-white drop-shadow-md" : "text-slate-600 dark:text-slate-300"
        )}>
          +{transactions.length}
        </span>
      )}

      <div className="relative z-10 w-full h-full p-1 flex flex-col justify-between">
        <span
          className={clsx(
            "text-[11px] font-black self-start leading-none mt-0.5",
            thumbnail 
              ? "text-white drop-shadow-md" 
              : isToday 
                ? "flex h-6 w-6 items-center justify-center rounded-full bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-sm"
                : "text-slate-800 dark:text-slate-100"
          )}
        >
          {dayNumber}
        </span>

        {hasTransactions && (
          <span
            className={clsx(
              "text-[8px] font-extrabold px-1 py-0.5 rounded truncate self-end max-w-full leading-none backdrop-blur-md",
              thumbnail 
                ? clsx("!bg-black/50", 
                    netAmount > 0 ? "!text-green-300" : 
                    netAmount < 0 ? "!text-red-300" : "!text-white"
                  )
                : amountTextColor
            )}
          >
            {displayAmount}
          </span>
        )}
      </div>
    </button>
  );
}
