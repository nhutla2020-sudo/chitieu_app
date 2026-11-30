"use client";

import { useMemo } from "react";
import { formatVND, formatDateVN } from "@/lib/format";
import type { Transaction } from "@/lib/types";

interface DayDetailPanelProps {
  date: string;
  transactions: Transaction[];
  onAdd: () => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
}

export function DayDetailPanel({
  date,
  transactions,
  onAdd,
  onEdit,
  onDelete,
}: DayDetailPanelProps) {
  const sorted = useMemo(
    () => [...transactions].sort((a, b) => a.time.localeCompare(b.time)),
    [transactions]
  );

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of transactions) {
      if (t.type === "income") income += t.amount;
      else if (t.type === "expense") expense += t.amount;
    }
    return { income, expense, balance: income - expense };
  }, [transactions]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">
          Chi tiết ngày {formatDateVN(date)}
        </h3>
      </div>

      <div className="grid grid-cols-3 gap-1 text-xs">
        <div className="rounded-md bg-green-50 p-2 text-green-700">
          <p className="font-medium">Thu</p>
          <p className="font-semibold">+{formatVND(totals.income)}</p>
        </div>
        <div className="rounded-md bg-red-50 p-2 text-red-700">
          <p className="font-medium">Chi</p>
          <p className="font-semibold">-{formatVND(totals.expense)}</p>
        </div>
        <div className="rounded-md bg-[hsl(var(--muted))] p-2">
          <p className="font-medium">Dư</p>
          <p
            className={[
              "font-semibold",
              totals.balance >= 0 ? "text-green-700" : "text-red-700",
            ].join(" ")}
          >
            {formatVND(totals.balance)}
          </p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-md border border-dashed border-[hsl(var(--border))] p-4 text-center text-sm text-[hsl(var(--muted-foreground))]">
          Chưa có giao dịch nào trong ngày này.
        </div>
      ) : (
        <ul className="space-y-1.5">
          {sorted.map((t) => (
            <li
              key={t.id}
              className="group flex items-center gap-2 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-2"
            >
              <button
                type="button"
                onClick={() => onEdit(t)}
                className="min-w-0 flex-1 text-left"
              >
                <p className="truncate text-sm font-medium">
                  {t.note || "(không ghi chú)"}
                </p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  {t.time} · {t.category}
                  {t.source === "ocr" && " · 📷 OCR"}
                  {t.bank && ` · ${t.bank}`}
                </p>
              </button>
              <span
                className={[
                  "shrink-0 text-sm font-semibold",
                  t.type === "income"
                    ? "text-green-600"
                    : t.type === "expense"
                    ? "text-red-600"
                    : "text-blue-600",
                ].join(" ")}
              >
                {t.type === "income" ? "+" : t.type === "expense" ? "-" : ""}
                {formatVND(t.amount)}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (confirm("Xóa giao dịch này?")) onDelete(t.id);
                }}
                className="shrink-0 rounded p-1 text-xs text-red-500 opacity-0 transition hover:bg-red-50 group-hover:opacity-100"
                aria-label="Xóa"
              >
                🗑
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={onAdd}
        className="w-full rounded-md bg-[hsl(var(--primary))] px-3 py-2 text-sm font-medium text-white hover:opacity-90"
      >
        + Thêm giao dịch
      </button>
    </div>
  );
}