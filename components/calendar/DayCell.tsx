"use client";

import { clsx } from "clsx";
import { Camera } from "lucide-react";
import type { Transaction } from "@/lib/types";

interface DayCellProps {
  date: string;
  transactions: Transaction[];
  isToday: boolean;
  isSelected: boolean;
  isCurrentMonth: boolean;
  onClick: () => void;
}

function formatShortCurrency(amount: number): string {
  if (amount >= 1000000) {
    return (amount / 1000000).toFixed(1).replace(".0", "") + "tr";
  }
  if (amount >= 1000) {
    return (amount / 1000).toFixed(0) + "k";
  }
  return amount.toString();
}

export function DayCell({
  date,
  transactions,
  isToday,
  isSelected,
  isCurrentMonth,
  onClick,
}: DayCellProps) {
  if (!date) return <div className="min-h-[90px] w-full" />;

  const dayNumber = parseInt(date.split("-")[2], 10);

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  const hasTransactions = transactions.length > 0;
  const hasOcr = transactions.some((t) => t.source === "ocr");

  let displayAmount = "";
  let amountColor = "";
  let bgColor = "";

  if (hasTransactions) {
        if (totalExpense >= totalIncome) {
      displayAmount = `-${formatShortCurrency(totalExpense)}`;
      amountColor = "text-red-700 border-red-300 dark:text-red-400 dark:border-red-900";
      bgColor = "bg-red-200/60 dark:bg-red-950/40"; // Đậm hơn bg-red-100
    } else {
      displayAmount = `+${formatShortCurrency(totalIncome)}`;
      amountColor = "text-green-700 border-green-300 dark:text-green-400 dark:border-green-900";
      bgColor = "bg-green-200/60 dark:bg-green-950/40"; // Đậm hơn bg-green-100
    }
  }

  return (
    <div
      onClick={onClick}
      className={clsx(
        "relative flex flex-col justify-between items-center w-full h-full min-h-[90px] p-1.5 cursor-pointer select-none transition-all duration-200 border m-[1px] rounded-lg",
        // Màu viền mặc định cho các ô không có giao dịch (để tạo lưới)
        !bgColor && "border-slate-100 dark:border-slate-800",
        // Các class động
        bgColor,
        !isCurrentMonth && "opacity-30",
        !isSelected && "hover:bg-slate-50 dark:hover:bg-slate-800/50"
      )}
    >
      <div className="w-full flex-1 flex flex-col items-center justify-center">
        {hasTransactions && (
          <div className="flex items-center gap-1">
            {hasOcr && (
              <Camera size={12} className={clsx("shrink-0", totalExpense >= totalIncome ? "text-red-600" : "text-green-600")} />
            )}
            <span
              className={clsx(
                "px-1.5 py-0.5 rounded-md border text-[10px] font-bold tracking-tight bg-white dark:bg-black/40",
                amountColor
              )}
            >
              {displayAmount}
            </span>
          </div>
        )}
        
        {transactions.length > 3 && (
           <span className="absolute top-1 right-1 text-[8px] font-bold bg-black/60 text-white px-1 rounded-full">
            +{transactions.length}
          </span>
        )}
      </div>

      <div className="w-full flex justify-center items-center pb-0.5">
        <span
          className={clsx(
            "text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full transition-colors",
            isToday
              ? "bg-blue-600 text-white shadow-sm"
              : isSelected 
              ? "text-blue-600"
              : "text-slate-700 dark:text-slate-300"
          )}
        >
          {dayNumber}
        </span>
      </div>
    </div>
  );
}