"use client";

import { useEffect, useState } from "react";
import { Camera } from "lucide-react";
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
  maxAbsBalanceInMonth: number;
  onClick: () => void;
}

export function DayCell({
  dateKey,
  dayNumber,
  isToday,
  isSelected,
  isCurrentMonth,
  transactions,
  maxAbsBalanceInMonth,
  onClick,
}: DayCellProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  // Lấy giao dịch mới nhất có ảnh
  const latestWithImage = [...transactions]
    .sort((a, b) => b.time.localeCompare(a.time))
    .find((t) => t.imageId);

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
  const dayBalance = income - expense;

  // Cường độ gradient = |balance| / maxAbsBalance
  const heat =
    maxAbsBalanceInMonth > 0
      ? Math.min(1, Math.abs(dayBalance) / maxAbsBalanceInMonth)
      : 0;

  // Gradient theo số dư ngày
  function getBalanceGradient(): string {
    if (!hasTx) return "hsl(var(--muted))";
    if (dayBalance === 0)
      return "linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)";

    if (dayBalance > 0) {
      // Dương → xanh
      if (heat < 0.2) return "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)";
      if (heat < 0.4) return "linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)";
      if (heat < 0.6) return "linear-gradient(135deg, #bbf7d0 0%, #86efac 100%)";
      if (heat < 0.8) return "linear-gradient(135deg, #86efac 0%, #4ade80 100%)";
      return "linear-gradient(135deg, #4ade80 0%, #16a34a 100%)";
    }

    // Âm → đỏ
    if (heat < 0.2) return "linear-gradient(135deg, #fef2f2 0%, #fecaca 100%)";
    if (heat < 0.4) return "linear-gradient(135deg, #fecaca 0%, #fca5a5 100%)";
    if (heat < 0.6) return "linear-gradient(135deg, #fca5a5 0%, #f87171 100%)";
    if (heat < 0.8) return "linear-gradient(135deg, #f87171 0%, #ef4444 100%)";
    return "linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)";
  }

  const useLightText = hasTx && heat >= 0.6;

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
          : { background: getBalanceGradient() }
      }
    >
      {/* Số ngày */}
      <span
        className="day-cell-number"
        style={
          !imageUrl && !useLightText
            ? { color: "hsl(var(--foreground))", textShadow: "none" }
            : undefined
        }
      >
        {dayNumber}
      </span>

      {/* Badge +N */}
      {count > 1 && (
        <span className="badge-count">
          {count - 1 > 9 ? "9+" : `+${count - 1}`}
        </span>
      )}

      {/* Số tiền */}
      <span
        className="day-cell-amount"
        style={
          !imageUrl && !useLightText
            ? {
                color: "hsl(var(--foreground))",
                textShadow: "none",
                background: "transparent",
                backdropFilter: "none",
              }
            : undefined
        }
      >
        {dayBalance > 0 ? "+" : dayBalance < 0 ? "-" : ""}
        {formatCompact(Math.abs(dayBalance))}
      </span>

      {/* Icon OCR */}
      {hasOcr && (
        <span
          style={{
            position: "absolute",
            bottom: "0.25rem",
            right: "0.375rem",
            zIndex: 2,
            color: useLightText || imageUrl ? "white" : "hsl(var(--foreground))",
          }}
        >
          <Camera size={10} />
        </span>
      )}
    </button>
  );
}