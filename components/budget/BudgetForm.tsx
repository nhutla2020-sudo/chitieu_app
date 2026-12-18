"use client";
import { LoaderCircle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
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
      toast.error("Ngân sách phải lớn hơn 0");
      return;
    }
    setSaving(true);
    try {
      await onSave(num);
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Có lỗi khi lưu ngân sách");
    } finally {
      setSaving(false);
    }
  }

  const monthLabel = `tháng ${currentMonth.getMonth() + 1}/${currentMonth.getFullYear()}`;

  return (
    <Portal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          // ✅ Thêm text-[hsl(var(--foreground))] để tự đổi màu chữ Sáng/Tối
          className="w-full max-w-sm rounded-[1.75rem] border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-5 text-[hsl(var(--foreground))] shadow-[0_24px_70px_rgba(5,18,40,0.34)]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-3 flex items-center justify-between">
            {/* ✅ Sửa màu chữ tiêu đề */}
            <h2 className="text-base font-semibold text-[hsl(var(--foreground))]">
              Ngân sách {monthLabel}
            </h2>
            <button
              onClick={onClose}
              type="button"
              className="soft-press flex h-11 w-11 items-center justify-center rounded-full text-[hsl(var(--muted-foreground))] transition-colors hover:bg-[hsl(var(--muted))] hover:text-[hsl(var(--foreground))]"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              {/* ✅ Sửa màu chữ nhãn (label) */}
              <label className="mb-1.5 block text-xs font-semibold text-[hsl(var(--muted-foreground))]">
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
                className="w-full min-h-12 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-3 py-3 text-base font-semibold text-[hsl(var(--foreground))] outline-none transition focus:border-[hsl(var(--primary))] focus:ring-4 focus:ring-[hsl(var(--primary))]/10"
              />
              <p className="mt-1 text-[10px] text-[hsl(var(--muted-foreground))]">
                App sẽ tự tính hạn mức/ngày dựa trên số này
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                // ✅ Sửa màu nền và chữ của nút Hủy ở Dark Mode
                className="soft-press min-h-12 flex-1 rounded-xl border border-[hsl(var(--border))] bg-transparent px-3 text-sm font-semibold text-[hsl(var(--foreground))] transition-colors hover:bg-[hsl(var(--muted))]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="gradient-primary soft-press min-h-12 flex-1 rounded-xl px-3 text-sm font-bold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? <span className="flex items-center justify-center gap-2"><LoaderCircle size={16} className="animate-spin" /> Đang lưu...</span> : "Lưu"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}
