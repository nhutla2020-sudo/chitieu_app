"use client";
import { Camera, Trash2, Calendar } from "lucide-react";
import { useMemo } from "react";
import { formatVND, formatDateVN } from "@/lib/format";
import type { Transaction } from "@/lib/types";
import { EmptyState } from "@/components/ui/EmptyState";
import { getCategoryName } from "@/lib/ocr/categoryMapper"; // ✅ Thêm import này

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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[hsl(var(--foreground))]">
          Chi tiết ngày {formatDateVN(date)}
        </h3>
      </div>

      {/* Bảng tổng hợp Thu / Chi / Dư */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 p-3 !text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/35 dark:!text-emerald-200">
          <p className="font-medium">Thu</p>
          <p className="font-semibold">+{formatVND(totals.income)}</p>
        </div>
        <div className="rounded-2xl border border-rose-100 bg-rose-50/80 p-3 !text-rose-800 dark:border-rose-900 dark:bg-rose-950/35 dark:!text-rose-200">
          <p className="font-medium">Chi</p>
          <p className="font-semibold">-{formatVND(totals.expense)}</p>
        </div>
        <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-3 text-[hsl(var(--foreground))]">
          <p className="font-medium">Dư</p>
          <p
            className={[
              "font-semibold",
              totals.balance >= 0
                ? "!text-green-700 dark:!text-green-400"
                : "!text-red-700 dark:!text-red-400",
            ].join(" ")}
          >
            {formatVND(totals.balance)}
          </p>
        </div>
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          icon={<Calendar size={20} />}
          title="Chưa có giao dịch"
          description="Bấm nút + để thêm giao dịch đầu tiên trong ngày"
        />
      ) : (
        <ul className="space-y-2">
          {sorted.map((t) => (
            <li
              key={t.id}
              className="group flex items-center gap-2 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3 shadow-[0_8px_22px_-20px_rgba(15,35,65,0.45)] transition-colors hover:bg-[hsl(var(--muted))]"
            >
              <button
                type="button"
                onClick={() => onEdit(t)}
                className="min-w-0 flex-1 text-left"
              >
                {/* Ghi chú: Ép màu chữ sáng ở dark mode */}
                <p className="text-[hsl(var(--foreground))] font-medium">
                  {t.note || "(không ghi chú)"}
                </p>
                
                {/* Dòng phụ: Đã sửa lỗi ngoặc thừa, đổi màu xám, dịch tên danh mục */}
                <p className="text-xs text-[hsl(var(--muted-foreground))]">
                  {t.time} · {getCategoryName(t.category)}
                  {t.source === "ocr" && (
                    <span className="inline-flex items-center gap-0.5 ml-1 text-[hsl(var(--primary-strong))]">
                      <Camera size={10} /> OCR
                    </span>
                  )}
                  {t.bank && ` · ${t.bank}`}
                </p>
              </button>
              
              {/* Số tiền: Ép màu sáng hơn ở dark mode để dễ đọc */}
              <span
                className={[
                  "shrink-0 text-sm font-semibold",
                  t.type === "income"
                    ? "text-green-600 dark:text-green-400"
                    : t.type === "expense"
                    ? "text-red-600 dark:text-red-400"
                    : "text-[hsl(var(--primary-strong))]",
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
                className="soft-press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-rose-600 transition hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/50"
                aria-label="Xóa"
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
