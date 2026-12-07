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
  if (!date) return <div className="w-full aspect-square" />;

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
      amountColor = "text-red-600 dark:text-red-400";
      bgColor = "bg-red-50 dark:bg-red-950/30"; 
    } else {
      displayAmount = `+${formatShortCurrency(totalIncome)}`;
      amountColor = "text-green-600 dark:text-green-400";
      bgColor = "bg-green-50 dark:bg-green-950/30"; 
    }
  }

  return (
    <div
      onClick={onClick}
      className={clsx(
        // ✅ Sử dụng aspect-square để ô luôn vuông vức trên mọi màn hình
        "relative flex flex-col justify-end w-full aspect-square p-0.5 m-0.5 cursor-pointer select-none transition-all duration-200 rounded-xl",
        bgColor ? bgColor : "hover:bg-slate-100 dark:hover:bg-slate-800/50",
        !isCurrentMonth && "opacity-30",
        isSelected && "ring-2 ring-blue-500 ring-inset bg-blue-50/50 dark:bg-blue-900/20"
      )}
    >
      {/* ICON OCR - Góc trái trên */}
      {hasOcr && (
        <div className="absolute top-0.5 left-0.5">
          <Camera size={10} className={clsx(totalExpense >= totalIncome ? "text-red-500" : "text-green-500")} />
        </div>
      )}

      {/* BADGE SỐ LƯỢNG - Góc phải trên (Thu nhỏ lại để không đè) */}
      {transactions.length > 3 && (
        <span className="absolute top-0.5 right-0.5 text-[8px] leading-none font-bold bg-black/50 text-white px-1 py-0.5 rounded-md z-10">
          +{transactions.length}
        </span>
      )}

      {/* HÀNG DƯỚI CÙNG: Ngày (Trái) - Tiền (Phải) */}
      <div className="flex w-full items-end justify-between mt-auto">
        {/* Số ngày */}
        <span
          className={clsx(
            "text-[10px] sm:text-xs font-semibold flex items-center justify-center rounded-full shrink-0",
            isToday ? "bg-blue-600 text-white w-4 h-4 sm:w-5 sm:h-5" 
                    : isSelected ? "text-blue-600" 
                    : "text-slate-700 dark:text-slate-300"
          )}
        >
          {dayNumber}
        </span>

        {/* Số tiền - Nằm gọn bên phải */}
        {hasTransactions && (
          <span
            className={clsx(
              // ✅ Thêm whitespace-nowrap và text-[8px] để chữ không bị rớt dòng
              "text-[8px] sm:text-[9px] font-bold tracking-tighter truncate max-w-[60%] text-right whitespace-nowrap leading-none pb-0.5",
              amountColor
            )}
          >
            {displayAmount}
          </span>
        )}
      </div>
    </div>
  );
}