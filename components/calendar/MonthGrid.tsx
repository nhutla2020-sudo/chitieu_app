"use client";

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
    <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <button
          onClick={onPrevMonth}
          className="rounded-md px-2 py-1 text-sm hover:bg-[hsl(var(--muted))]"
          aria-label="Tháng trước"
          type="button"
        >
          ◀
        </button>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold">{monthLabel}</h2>
          <button
            onClick={onToday}
            type="button"
            className="rounded-md border border-[hsl(var(--border))] px-2 py-0.5 text-xs hover:bg-[hsl(var(--muted))]"
          >
            Hôm nay
          </button>
        </div>
        <button
          onClick={onNextMonth}
          className="rounded-md px-2 py-1 text-sm hover:bg-[hsl(var(--muted))]"
          aria-label="Tháng sau"
          type="button"
        >
          ▶
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="py-1 text-center text-xs font-medium text-[hsl(var(--muted-foreground))]"
          >
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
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
              onClick={() => onSelectDate(key)}
            />
          );
        })}
      </div>
    </div>
  );
}