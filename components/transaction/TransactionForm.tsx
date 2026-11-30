"use client";

import { useEffect, useState } from "react";
import { CATEGORIES } from "@/lib/ocr/categoryMapper";
import type {
  Transaction,
  TransactionInput,
  TransactionType,
  PaymentMethod,
} from "@/lib/types";

interface TransactionFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (input: TransactionInput) => Promise<void>;
  initial?: Transaction | null;
  defaultDate: string;
}

const TYPES: { value: TransactionType; label: string }[] = [
  { value: "expense", label: "Chi tiêu" },
  { value: "income", label: "Thu nhập" },
  { value: "transfer", label: "Chuyển khoản" },
];

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Tiền mặt" },
  { value: "bank", label: "Chuyển khoản" },
  { value: "card", label: "Thẻ" },
  { value: "ewallet", label: "Ví điện tử" },
];

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

export function TransactionForm({
  open,
  onClose,
  onSave,
  initial,
  defaultDate,
}: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("an_uong");
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState(nowTime());
  const [note, setNote] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [bank, setBank] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Reset form khi mở
  useEffect(() => {
    if (!open) return;
    if (initial) {
      setType(initial.type);
      setAmount(String(initial.amount));
      setCategory(initial.category);
      setDate(initial.date);
      setTime(initial.time);
      setNote(initial.note ?? "");
      setMethod(initial.method);
      setBank(initial.bank ?? "");
    } else {
      setType("expense");
      setAmount("");
      setCategory("an_uong");
      setDate(defaultDate);
      setTime(nowTime());
      setNote("");
      setMethod("cash");
      setBank("");
    }
    setError("");
  }, [open, initial, defaultDate]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const numAmount = parseInt(amount.replace(/[.,\s]/g, ""), 10);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError("Số tiền phải lớn hơn 0");
      return;
    }
    if (!date) {
      setError("Vui lòng chọn ngày");
      return;
    }

    setSaving(true);
    try {
      const input: TransactionInput = {
        type,
        amount: numAmount,
        category,
        date,
        time: time || nowTime(),
        note: note.trim() || undefined,
        method,
        bank: method === "bank" ? bank.trim() || undefined : undefined,
        source: initial?.source ?? "manual",
        confidence: initial?.confidence,
      };
      await onSave(input);
      onClose();
    } catch (err) {
      console.error(err);
      setError("Có lỗi khi lưu, thử lại");
    } finally {
      setSaving(false);
    }
  }

  // Format số tiền khi gõ
  function handleAmountChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/[^\d]/g, "");
    if (!raw) {
      setAmount("");
      return;
    }
    setAmount(new Intl.NumberFormat("vi-VN").format(parseInt(raw, 10)));
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-[hsl(var(--card))] p-4 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {initial ? "Sửa giao dịch" : "Thêm giao dịch"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm hover:bg-[hsl(var(--muted))]"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Loại */}
          <div>
            <label className="mb-1 block text-xs font-medium">Loại</label>
            <div className="grid grid-cols-3 gap-1">
              {TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={[
                    "rounded-md border px-2 py-1.5 text-xs font-medium transition",
                    type === t.value
                      ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))] text-white"
                      : "border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]",
                  ].join(" ")}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Số tiền */}
          <div>
            <label className="mb-1 block text-xs font-medium">Số tiền</label>
            <input
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={handleAmountChange}
              placeholder="0"
              className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-base font-semibold focus:border-[hsl(var(--primary))] focus:outline-none"
              required
            />
          </div>

          {/* Danh mục */}
          <div>
            <label className="mb-1 block text-xs font-medium">Danh mục</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Ngày + giờ */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Ngày</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Giờ</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-2 text-sm"
              />
            </div>
          </div>

          {/* Phương thức */}
          <div>
            <label className="mb-1 block text-xs font-medium">Phương thức</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm"
            >
              {METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* Ngân hàng (chỉ khi bank) */}
          {method === "bank" && (
            <div>
              <label className="mb-1 block text-xs font-medium">Ngân hàng</label>
              <input
                type="text"
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                placeholder="VCB, TCB, MB..."
                className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm"
              />
            </div>
          )}

          {/* Ghi chú */}
          <div>
            <label className="mb-1 block text-xs font-medium">Ghi chú</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Ăn trưa với khách"
              rows={2}
              className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm"
            />
          </div>

          {error && (
            <p className="rounded-md bg-red-50 p-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-[hsl(var(--border))] px-3 py-2 text-sm font-medium hover:bg-[hsl(var(--muted))]"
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
  );
}