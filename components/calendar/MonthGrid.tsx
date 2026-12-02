"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";
import { DayCell } from "./DayCell";
import { toDateKey } from "@/lib/format";
import type { Transaction } from "@/lib/types";

interface MonthGridProps {
  currentMonth: Date;
  transactions: Transaction[];
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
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
  const byDate = useMemo(() => {
    const m: Record<string, Transaction[]> = {};
    for (const t of transactions) {
      (m[t.date] ??= []).push(t);
    }
    for (const k of Object.keys(m)) {
      m[k].sort((a, b) => a.time.localeCompare(b.time));
    }
    return m;
  }, [transactions]);

// Tính tổng chi lớn nhất trong tháng (để làm heatmap)
// Tính số dư lớn nhất (âm/dương) trong tháng — dùng để scale gradient
const maxAbsBalanceInMonth = useMemo(() => {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const ym = `${year}-${String(month + 1).padStart(2, "0")}`;

  const balanceByDate: Record<string, number> = {};
  for (const t of transactions) {
    if (!t.date.startsWith(ym)) continue;
    if (t.type === "income") {
      balanceByDate[t.date] = (balanceByDate[t.date] ?? 0) + t.amount;
    } else if (t.type === "expense") {
      balanceByDate[t.date] = (balanceByDate[t.date] ?? 0) - t.amount;
    }
  }

  const absValues = Object.values(balanceByDate).map((v) => Math.abs(v));
  return Math.max(1, ...absValues);
}, [transactions, currentMonth]);

  const cells = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const firstWeekday = (firstDay.getDay() + 6) % 7;
    const startDate = new Date(year, month, 1 - firstWeekday);
    const result: { date: Date; isCurrentMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      result.push({ date: d, isCurrentMonth: d.getMonth() === month });
    }
    return result;
  }, [currentMonth]);

  const todayKey = toDateKey(new Date());
  const monthLabel = `Tháng ${currentMonth.getMonth() + 1}/${currentMonth.getFullYear()}`;

  return (
    <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3 shadow-sm">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between">
        <button
          onClick={onPrevMonth}
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-full text-sm text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
          aria-label="Tháng trước"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-[hsl(var(--foreground))]">{monthLabel}</h2>
          <button
            onClick={onToday}
            type="button"
            className="rounded-full border border-[hsl(var(--border))] px-2.5 py-0.5 text-[10px] font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
          >
            Hôm nay
          </button>
        </div>
        <button
          onClick={onNextMonth}
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-full text-sm text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
          aria-label="Tháng sau"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Weekdays */}
      <div className="mb-1.5 grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="py-1 text-center text-[10px] font-semibold uppercase tracking-wider text-[hsl(var(--muted-foreground))]"
          >
            {w}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map(({ date, isCurrentMonth }) => {
          const key = toDateKey(date);
          return (
            <DayCell
  key={key}
  dateKey={key}
  dayNumber={date.getDate()}
  isToday={key === todayKey}
  isSelected={key === selectedDate}
  isCurrentMonth={isCurrentMonth}
  transactions={byDate[key] ?? []}
  maxAbsBalanceInMonth={maxAbsBalanceInMonth}
  onClick={() => onSelectDate(key)}
/>
          );
        })}
      </div>
    </div>
  );
}