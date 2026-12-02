"use client";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Portal } from "@/components/ui/Portal";

interface Props {
  open: boolean;
  currentMonth: Date;
  currentLimit: number;
  onClose: () => void;
  onSave: (limit: number) => Promise<void>;
}

export function BudgetForm({
  open,
  currentMonth,
  currentLimit,
  onClose,
  onSave,
}: Props) {
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAmount(
      currentLimit > 0
        ? new Intl.NumberFormat("vi-VN").format(currentLimit)
        : ""
    );
  }, [open, currentLimit]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = parseInt(amount.replace(/[.,\s]/g, ""), 10);
    if (isNaN(num) || num <= 0) {
      alert("Ngân sách phải lớn hơn 0");
      return;
    }
    setSaving(true);
    try {
      await onSave(num);
      onClose();
    } catch (err) {
      console.error(err);
      alert("Có lỗi khi lưu");
    } finally {
      setSaving(false);
    }
  }

  const monthLabel = `tháng ${currentMonth.getMonth() + 1}/${currentMonth.getFullYear()}`;

  return (
    <Portal>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl bg-[hsl(var(--card))] p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold">Ngân sách {monthLabel}</h2>
          <button
            onClick={onClose}
            type="button"
            className="rounded px-2 py-1 text-sm hover:bg-[hsl(var(--muted))]"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium">
              Hạn mức chi tiêu tháng
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^\d]/g, "");
                setAmount(
                  raw
                    ? new Intl.NumberFormat("vi-VN").format(parseInt(raw, 10))
                    : ""
                );
              }}
              placeholder="VD: 10.000.000"
              autoFocus
              className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-base font-semibold focus:border-[hsl(var(--primary))] focus:outline-none"
            />
            <p className="mt-1 text-[10px] text-[hsl(var(--muted-foreground))]">
              App sẽ tự tính hạn mức/ngày dựa trên số này
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-[hsl(var(--border))] px-3 py-2 text-sm hover:bg-[hsl(var(--muted))]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-md bg-[hsl(var(--primary))] px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Đang lưu..." : "Lưu"}
            </button>
          </div>
        </form>
      </div>
    </div>
    </Portal>
  );
}