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
  let bgColor = "bg-slate-200/50 dark:bg-slate-800/50"; 

  if (hasTransactions) {
    // ✅ Tính số dư thực tế của ngày (Thu - Chi)
    const netAmount = totalIncome - totalExpense; 

    if (netAmount > 0) {
      // Nếu dư (Thu > Chi) -> Hiển thị số dương màu xanh
      displayAmount = `+${formatShortCurrency(netAmount)}`;
      amountColor = "text-green-700 bg-white/90 dark:text-green-300 dark:bg-black/60 shadow-sm";
      bgColor = "bg-green-200/70 dark:bg-green-950/60";
    } else if (netAmount < 0) {
      // Nếu âm (Chi > Thu) -> Hiển thị số âm màu đỏ
      displayAmount = `-${formatShortCurrency(Math.abs(netAmount))}`;
      amountColor = "text-red-700 bg-white/90 dark:text-red-300 dark:bg-black/60 shadow-sm";
      bgColor = "bg-red-200/70 dark:bg-red-950/60";
    } else {
      // Nếu Thu = Chi (Hòa vốn) -> Hiển thị 0 hoặc số dương
      displayAmount = `0`;
      amountColor = "text-slate-700 bg-white/90 dark:text-slate-300 dark:bg-black/60 shadow-sm";
      bgColor = "bg-slate-200/70 dark:bg-slate-800/60";
    }
  }
  return (
    <div
      onClick={onClick}
      className={clsx(
        "relative flex flex-col justify-end w-full aspect-square m-0.5 cursor-pointer select-none transition-all duration-200 rounded-2xl overflow-hidden border border-black/5 dark:border-white/5",
        !thumbnail && bgColor,
        // Chỉ giảm độ mờ cho những ngày không thuộc tháng hiện tại
        !isCurrentMonth && "opacity-40 grayscale-[50%]",
        isSelected && "ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-[hsl(var(--background))]"
      )}
    >
      {/* LỚP NỀN ẢNH */}
      {thumbnail && (
        <>
          <img
            src={thumbnail}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        </>
      )}

      {/* NỘI DUNG */}
      <div className="relative z-10 w-full h-full p-1.5 flex flex-col justify-between">
        
        {/* Hàng trên: Tiền và Badge */}
        <div className="flex w-full justify-end items-start gap-1">
          {transactions.length > 1 && (
            <span className={clsx(
              "text-[8px] font-bold px-1 py-0.5 rounded-md",
              thumbnail ? "bg-black/60 text-white backdrop-blur-sm" : "bg-white/60 text-slate-800 shadow-sm"
            )}>
              +{transactions.length}
            </span>
          )}

          {hasTransactions && (
            <span
              className={clsx(
                "text-[9px] font-extrabold px-1.5 py-0.5 rounded-md backdrop-blur-sm",
                amountColor,
                thumbnail && "!bg-black/60 !text-white"
              )}
            >
              {displayAmount}
            </span>
          )}
        </div>

        {/* Hàng dưới: Số ngày */}
        <div className="flex w-full justify-start">
          <span
            className={clsx(
              "text-[12px] font-extrabold", // Tăng độ đậm và size của số ngày lên
              thumbnail 
                ? "text-white drop-shadow-md" 
                : isToday 
                  ? "bg-blue-600 text-white w-5 h-5 flex items-center justify-center rounded-full shadow-sm" 
                  : "text-slate-900 dark:text-slate-100" // Đổi sang màu đen/xám đậm nhất
            )}
          >
            {dayNumber}
          </span>
        </div>

      </div>
    </div>
  );
}