"use client";
import { Camera } from "lucide-react";
import { useEffect, useState } from "react";
import { formatCompact } from "@/lib/format";
import { getImage } from "@/lib/db";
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
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  // Lấy giao dịch mới nhất có ảnh
  const latestWithImage = [...transactions]
    .sort((a, b) => b.time.localeCompare(a.time))
    .find((t) => t.imageId);

  // Load ảnh từ IndexedDB
  useEffect(() => {
    let mounted = true;
    if (latestWithImage?.imageId) {
      getImage(latestWithImage.imageId).then((base64) => {
        if (mounted) setImageUrl(base64);
      });
    } else {
      setImageUrl(null);
    }
    return () => {
      mounted = false;
    };
  }, [latestWithImage?.imageId]);

  // Tính tổng thu/chi
  let income = 0;
  let expense = 0;
  let hasOcr = false;
  for (const t of transactions) {
    if (t.type === "income") income += t.amount;
    else if (t.type === "expense") expense += t.amount;
    if (t.source === "ocr" || t.source === "shortcut") hasOcr = true;
  }

  const hasTx = transactions.length > 0;
  const count = transactions.length;
  const mainAmount = expense > 0 ? -expense : income;

  // Ô trống
  if (!hasTx) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={[
          "relative flex aspect-square flex-col items-center justify-center rounded-xl border text-xs transition",
          isCurrentMonth
            ? "border-[hsl(var(--border))] bg-[hsl(var(--card))] hover:border-[hsl(var(--primary))]"
            : "border-transparent bg-[hsl(var(--muted))] opacity-40",
          isSelected ? "ring-2 ring-[hsl(var(--primary))] ring-offset-1" : "",
        ].join(" ")}
      >
        <span
          className={[
            "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold",
            isToday
              ? "bg-[hsl(var(--primary))] text-white"
              : "text-[hsl(var(--foreground))]",
          ].join(" ")}
        >
          {dayNumber}
        </span>
      </button>
    );
  }

  // Ô có giao dịch
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "day-cell-image relative",
        !isCurrentMonth && "opacity-40",
        isSelected && "ring-2 ring-[hsl(var(--primary))] ring-offset-1",
      ]
        .filter(Boolean)
        .join(" ")}
      style={
        imageUrl
          ? { backgroundImage: `url(${imageUrl})` }
          : {
              background:
                expense > 0
                  ? "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)"
                  : "linear-gradient(135deg, #22c55e 0%, #16a34a 100%)",
            }
      }
    >
      {/* Số ngày */}
      <span className="day-cell-number">{dayNumber}</span>

      {/* Badge +N */}
      {count > 1 && (
        <span className="badge-count">
          {count - 1 > 9 ? "9+" : `+${count - 1}`}
        </span>
      )}

      {/* Số tiền */}
      <span className="day-cell-amount">
        {mainAmount < 0 ? "-" : "+"}
        {formatCompact(Math.abs(mainAmount))}
      </span>

      {/* Icon OCR nhỏ */}
      {hasOcr && (
        <span
          style={{
            position: "absolute",
            bottom: "0.25rem",
            right: "0.375rem",
            zIndex: 2,
            color: "white",
          }}
        >
          <Camera size={10} />
        </span>
      )}
    </button>
  );
}