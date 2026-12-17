"use client";

import { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayCell } from "./DayCell";
import type { Transaction } from "@/lib/types";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isToday as isTodayFn,
} from "date-fns";
import { vi } from "date-fns/locale"; // ✅ Để hiển thị tháng bằng tiếng Việt

interface MonthGridProps {
  currentMonth: Date;
  transactions: Transaction[];
  selectedDate: string | null; // "YYYY-MM-DD"
  onSelectDate: (date: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
}

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export function MonthGrid({
  currentMonth,
  transactions,
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onToday,
}: MonthGridProps) {
  // Tính toán danh sách 42 ngày (6 tuần) cho lưới lịch
  const days = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    // startOfWeek với { weekStartsOn: 1 } để tuần bắt đầu từ Thứ 2
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [currentMonth]);

  // ✅ Tính mức chi cao nhất và mức THU cao nhất trong tháng để làm Heatmap
  const { maxExpenseInMonth, maxIncomeInMonth } = useMemo(() => {
    const monthStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`;
    const monthlyTxs = transactions.filter(t => t.date.startsWith(monthStr));
    
    const dailyExpenses: Record<string, number> = {};
    const dailyIncomes: Record<string, number> = {};
    
    monthlyTxs.forEach(t => {
      if (t.type === "expense") {
        dailyExpenses[t.date] = (dailyExpenses[t.date] || 0) + t.amount;
      } else if (t.type === "income") {
        dailyIncomes[t.date] = (dailyIncomes[t.date] || 0) + t.amount;
      }
    });

    return {
      maxExpenseInMonth: Math.max(...Object.values(dailyExpenses), 0),
      maxIncomeInMonth: Math.max(...Object.values(dailyIncomes), 0)
    };
  }, [transactions, currentMonth]);

  return (
    <div className="surface-card flex w-full flex-col overflow-hidden">
      
      {/* HEADER: Chuyển tháng */}
      <div className="flex items-center justify-between border-b border-[hsl(var(--border))] p-3 sm:p-4">
        <button
          onClick={onPrevMonth}
          className="soft-press flex h-11 w-11 items-center justify-center rounded-full text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
          aria-label="Tháng trước"
        >
          <ChevronLeft size={20} className="text-[hsl(var(--foreground))]" />
        </button>
        
        <div className="flex items-center gap-3">
          <h2 className="text-base font-bold text-[hsl(var(--foreground))] capitalize">
            {format(currentMonth, "MMMM, yyyy", { locale: vi })}
          </h2>
          <button
            onClick={onToday}
            className="soft-press min-h-10 rounded-full bg-[hsl(var(--accent))] px-3 text-xs font-semibold text-[hsl(var(--accent-foreground))] transition-colors hover:brightness-95"
          >
            Hôm nay
          </button>
        </div>

        <button
          onClick={onNextMonth}
          className="soft-press flex h-11 w-11 items-center justify-center rounded-full text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
          aria-label="Tháng sau"
        >
          <ChevronRight size={20} className="text-[hsl(var(--foreground))]" />
        </button>
      </div>

      {/* THỨ TRONG TUẦN */}
      <div className="grid grid-cols-7 border-b border-[hsl(var(--border))] bg-[hsl(var(--muted))]/55">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-2 text-center text-[11px] font-semibold text-[hsl(var(--muted-foreground))]"
          >
            {day}
          </div>
        ))}
      </div>

      {/* LƯỚI NGÀY */}
      <div className="grid auto-rows-fr grid-cols-7 gap-1.5 p-2">
        {days.map((day) => {
          const dateStr = format(day, "yyyy-MM-dd");
          
          // Lấy giao dịch của ngày này
          const dayTransactions = transactions.filter(
            (t) => t.date === dateStr
          );

          return (
            <div
              key={dateStr}
              className="w-full"
            >
              <DayCell
                date={dateStr}
                transactions={dayTransactions}
                isToday={isTodayFn(day)}
                isSelected={selectedDate === dateStr}
                isCurrentMonth={isSameMonth(day, currentMonth)}
                onClick={() => onSelectDate(dateStr)}
                maxExpenseInMonth={maxExpenseInMonth} // ✅ Truyền mức chi cao nhất
                maxIncomeInMonth={maxIncomeInMonth}   // ✅ Truyền mức thu cao nhất
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
