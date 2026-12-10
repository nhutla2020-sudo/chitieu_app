"use client";
import { vi } from "date-fns/locale"; 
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
  const days = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [currentMonth]);

  // ✅ Tính mức chi cao nhất trong tháng
  const maxExpenseInMonth = useMemo(() => {
    const monthlyTxs = transactions.filter(t => 
      t.date.startsWith(`${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`)
    );
    const dailyExpenses: Record<string, number> = {};
    monthlyTxs.forEach(t => {
      if (t.type === "expense") {
        dailyExpenses[t.date] = (dailyExpenses[t.date] || 0) + t.amount;
      }
    });
    return Math.max(...Object.values(dailyExpenses), 0);
  }, [transactions, currentMonth]);

  return (
    // ✅ Đã đóng thẻ div đúng cách ở cuối file
    <div className="flex flex-col w-full bg-[hsl(var(--card))] rounded-2xl border border-[hsl(var(--border))] overflow-hidden shadow-sm">
      
      {/* HEADER: Chuyển tháng */}
      <div className="flex items-center justify-between p-3 border-b border-[hsl(var(--border))]">
        <button
          onClick={onPrevMonth}
          className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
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
            className="text-xs px-2.5 py-1 rounded-full bg-blue-100 text-blue-700 font-medium hover:bg-blue-200 transition-colors dark:bg-blue-900/40 dark:text-blue-300"
          >
            Hôm nay
          </button>
        </div>

        <button
          onClick={onNextMonth}
          className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Tháng sau"
        >
          <ChevronRight size={20} className="text-[hsl(var(--foreground))]" />
        </button>
      </div>

      {/* THỨ TRONG TUẦN */}
      <div className="grid grid-cols-7 border-b border-[hsl(var(--border))] bg-slate-50/50 dark:bg-slate-900/20">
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
      <div className="grid grid-cols-7 auto-rows-fr gap-1.5 p-2">
        {days.map((day) => {
          const dateStr = format(day, "yyyy-MM-dd");
          const dayTransactions = transactions.filter(
            (t) => t.date === dateStr
          );

          return (
            <div key={dateStr} className="w-full">
              <DayCell
                date={dateStr}
                transactions={dayTransactions}
                isToday={isTodayFn(day)}
                isSelected={selectedDate === dateStr}
                isCurrentMonth={isSameMonth(day, currentMonth)}
                onClick={() => onSelectDate(dateStr)}
                maxExpenseInMonth={maxExpenseInMonth} // ✅ Thêm dòng này

              />
            </div>
          );
        })}
      </div>
    </div>
  );
}