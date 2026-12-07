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
}: DayCellProps) {
  if (!date) return <div className="w-full aspect-square" />;

  const dayNumber = parseInt(date.split("-")[2], 10);

  const totalIncome = transactions.filter((t) => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = transactions.filter((t) => t.type === "expense").reduce((sum, t) => sum + t.amount, 0);

  const hasTransactions = transactions.length > 0;
  const thumbnail = transactions.find((t) => t.imageBase64)?.imageBase64;

  let displayAmount = "";
  let amountColor = "";
  let bgColor = "bg-slate-100/50 dark:bg-slate-800/30"; 

  if (hasTransactions) {
    const netAmount = totalIncome - totalExpense;
    if (netAmount > 0) {
      displayAmount = `+${formatShortCurrency(netAmount)}`;
      amountColor = "text-green-700 bg-green-100 dark:text-green-300 dark:bg-green-900";
      bgColor = "bg-green-100/80 dark:bg-green-950/40";
    } else if (netAmount < 0) {
      displayAmount = `-${formatShortCurrency(Math.abs(netAmount))}`;
      amountColor = "text-red-700 bg-red-100 dark:text-red-300 dark:bg-red-900";
      bgColor = "bg-red-100/80 dark:bg-red-950/40";
    } else {
      displayAmount = `0`;
      amountColor = "text-slate-700 bg-slate-200 dark:text-slate-300 dark:bg-slate-800";
      bgColor = "bg-slate-200/80 dark:bg-slate-800/40";
    }
  }

  return (
    <div
      onClick={onClick}
      className={clsx(
        // ✅ Dùng aspect-square để ô luôn vuông, giữ nguyên tỷ lệ khi zoom
        "relative flex flex-col w-full aspect-square m-0.5 cursor-pointer select-none transition-all duration-200 rounded-2xl overflow-hidden border border-black/5 dark:border-white/5",
        !thumbnail && bgColor,
        !isCurrentMonth && "opacity-40 grayscale-[50%]",
        isSelected && "ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-[hsl(var(--background))]"
      )}
    >
      {/* LỚP NỀN ẢNH */}
      {thumbnail && (
        <>
          <img src={thumbnail} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        </>
      )}

      {/* BADGE (Đóng đinh góc trên phải) */}
      {transactions.length > 1 && (
        <span className={clsx(
          "absolute top-1 right-1 z-50 text-[9px] font-extrabold px-1.5 py-0.5 rounded shadow-sm border",
          thumbnail 
            ? "bg-black/60 text-white border-white/20 backdrop-blur-md" 
            : "bg-white text-slate-800 border-black/5"
        )}>
          +{transactions.length}
        </span>
      )}

      {/* ✅ DÙNG GRID CHỐNG VỠ: Hàng trên chứa số ngày, Hàng dưới chứa tiền */}
      <div className="relative z-10 w-full h-full p-1 flex flex-col justify-between">
        {/* Số ngày - Nằm trên */}
        <span
          className={clsx(
            "text-[11px] font-black self-start leading-none",
            thumbnail 
              ? "text-white drop-shadow-md" 
              : isToday 
                ? "bg-blue-600 text-white w-5 h-5 flex items-center justify-center rounded-full shadow-sm" 
                : "text-slate-900 dark:text-slate-100"
          )}
        >
          {dayNumber}
        </span>

        {/* Số tiền - Nằm dưới, tự động thu nhỏ nếu quá dài */}
        {hasTransactions && (
          <span
            className={clsx(
              "text-[8px] font-extrabold px-1 py-0.5 rounded truncate self-end max-w-full leading-none backdrop-blur-sm",
              amountColor,
              thumbnail && "!bg-black/60 !text-white"
            )}
          >
            {displayAmount}
          </span>
        )}
      </div>
    </div>
  );
}