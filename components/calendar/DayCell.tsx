"use client";

import { formatCompact } from "@/lib/format";
import type { Transaction } from "@/lib/types";

interface DayCellProps {
  dateKey: string;
  dayNumber: number;
  isToday: boolean;
  isSelected: boolean;
  isCurrentMonth: boolean;
  transactions: Transaction[];
  onClick: () => void;
}

export function DayCell({
  dateKey,
  dayNumber,
  isToday,
  isSelected,
  isCurrentMonth,
  transactions,
  onClick,
}: DayCellProps) {
  let income = 0;
  let expense = 0;
  let hasOcr = false;
  for (const t of transactions) {
    if (t.type === "income") income += t.amount;
    else if (t.type === "expense") expense += t.amount;
    if (t.source === "ocr" || t.source === "shortcut") hasOcr = true;
  }

  const visible = transactions.slice(0, 2);
  const remaining = transactions.length - visible.length;

  return (
    <button
      type="button"
      onClick={onClick}
      data-date={dateKey}
      className={[
        "relative flex flex-col items-stretch rounded-lg border p-1.5 text-left transition",
        "min-h-[88px] sm:min-h-[110px]",
        isCurrentMonth
          ? "bg-[hsl(var(--card))] hover:border-[hsl(var(--primary))]"
          : "opacity-40 bg-[hsl(var(--muted))]",
        isSelected
          ? "border-[hsl(var(--primary))] ring-2 ring-[hsl(var(--primary))]/30"
          : "border-[hsl(var(--border))]",
      ].join(" ")}
    >
      <div className="flex items-center justify-between">
        <span
          className={[
            "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
            isToday
              ? "bg-[hsl(var(--primary))] text-white"
              : "text-[hsl(var(--foreground))]",
          ].join(" ")}
        >
          {dayNumber}
        </span>
        {hasOcr && <span className="text-[10px]">📷</span>}
      </div>

      <div className="mt-1 flex-1 space-y-0.5 overflow-hidden">
        {visible.map((t) => (
          <div
            key={t.id}
            className={[
              "truncate rounded px-1 text-[10px] leading-tight",
              t.type === "income"
                ? "bg-green-100 text-green-700"
                : t.type === "expense"
                ? "bg-red-100 text-red-700"
                : "bg-blue-100 text-blue-700",
            ].join(" ")}
          >
            {t.type === "income" ? "+" : t.type === "expense" ? "-" : ""}
            {formatCompact(t.amount)}
          </div>
        ))}
        {remaining > 0 && (
          <div className="text-[10px] text-[hsl(var(--muted-foreground))]">
            +{remaining}
          </div>
        )}
      </div>

      {(income > 0 || expense > 0) && (
        <div className="mt-1 flex items-center justify-between text-[10px] font-medium">
          {income > 0 && (
            <span className="text-green-600">+{formatCompact(income)}</span>
          )}
          {expense > 0 && (
            <span className="ml-auto text-red-600">-{formatCompact(expense)}</span>
          )}
        </div>
      )}
    </button>
  );
}