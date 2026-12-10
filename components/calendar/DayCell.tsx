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
  let bgColor = "bg-slate-50 dark:bg-slate-800/30"; 
  let amountTextColor = "";

  if (hasTransactions) {
    if (netAmount > 0) {
      // ✅ NGÀY CÓ LÃI (THU > CHI): TÍNH ĐỘ ĐẬM NHẠT CHO MÀU XANH
      displayAmount = `+${formatShortCurrency(netAmount)}`;
      
      const percent = maxIncomeInMonth > 0 ? (totalIncome / maxIncomeInMonth) : 0;
      
      if (percent < 0.3) {
        bgColor = "bg-green-50 dark:bg-green-950/20 border-green-100 dark:border-green-900/50";
        amountTextColor = "text-green-500 dark:text-green-400";
      } else if (percent < 0.7) {
        bgColor = "bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-800";
        amountTextColor = "text-green-600 dark:text-green-400";
      } else {
        bgColor = "bg-green-200 dark:bg-green-900/50 border-green-300 dark:border-green-700";
        amountTextColor = "text-green-700 dark:text-green-300";
      }

    } else if (netAmount < 0) {
      // ✅ NGÀY CHI TIÊU (CHI > THU): TÍNH ĐỘ ĐẬM NHẠT CHO MÀU ĐỎ
      displayAmount = `-${formatShortCurrency(Math.abs(netAmount))}`;
      
      const percent = maxExpenseInMonth > 0 ? (totalExpense / maxExpenseInMonth) : 0;
      
      if (percent < 0.3) {
        bgColor = "bg-red-50 dark:bg-red-950/20 border-red-100 dark:border-red-900/50";
        amountTextColor = "text-red-500 dark:text-red-400";
      } else if (percent < 0.7) {
        bgColor = "bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-800";
        amountTextColor = "text-red-600 dark:text-red-400";
      } else {
        bgColor = "bg-red-200 dark:bg-red-900/50 border-red-300 dark:border-red-700";
        amountTextColor = "text-red-700 dark:text-red-300";
      }
    } else {
      // Hòa vốn
      displayAmount = `0`;
      bgColor = "bg-slate-200 dark:bg-slate-700/40 border-slate-300 dark:border-slate-600";
      amountTextColor = "text-slate-700 dark:text-slate-300";
    }
  }

  return (
    <div
      onClick={onClick}
      className={clsx(
        "relative flex flex-col w-full aspect-square m-0.5 cursor-pointer select-none transition-all duration-200 rounded-2xl overflow-hidden border",
        !thumbnail ? bgColor : "border-black/5 dark:border-white/5",
        !isCurrentMonth && "opacity-40 grayscale-[50%]",
        isSelected && "ring-2 ring-teal-500 ring-offset-2 dark:ring-offset-[hsl(var(--background))]"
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
                ? "bg-teal-500 text-white w-5 h-5 flex items-center justify-center rounded-full shadow-sm" 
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
    </div>
  );
}