"use client";
import { AlertTriangle, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { ParseResult } from "@/lib/ocr/parser";
import { CATEGORIES } from "@/lib/ocr/categoryMapper";
import type { TransactionInput, TransactionType, PaymentMethod } from "@/lib/types";
import { toast } from "sonner";

interface OcrReviewModalProps {
  open: boolean;
  result: ParseResult | null;
  imageBase64: string | null;
  onClose: () => void;
  onSave: (input: TransactionInput, imageBase64: string) => Promise<void>;
}

export function OcrReviewModal({
  open,
  result,
  imageBase64,
  onClose,
  onSave,
}: OcrReviewModalProps) {
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("khac");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("bank");
  const [bank, setBank] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !result) return;
    setType(result.type);
    setAmount(result.amount ? String(result.amount) : "");
    setCategory(result.category);
    setDate(result.date);
    setTime(result.time);
    setNote(result.note);
    setMethod("bank");
    setBank(result.bank ?? "");
  }, [open, result]);

  if (!open || !result) return null;

  const missing = new Set(result.missingFields);
  const confidencePct = Math.round(result.confidence * 100);

  async function handleSave() {
    const num = parseInt(amount.replace(/[.,\s]/g, ""), 10);
    if (isNaN(num) || num <= 0) {
      toast.error("Số tiền không hợp lệ");
      return;
    }
    setSaving(true);
    try {
      await onSave(
        {
          type,
          amount: num,
          category,
          date,
          time,
          note: note.trim() || undefined,
          method,
          bank: method === "bank" ? bank.trim() || undefined : undefined,
          source: "ocr",
          confidence: result!.confidence,
        },
        imageBase64 ?? ""
      );
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Có lỗi khi lưu");
    } finally {
      setSaving(false);
    }
  }

  function fieldIcon(name: string) {
    if (missing.has(name)) return <AlertTriangle size={12} className="text-yellow-500" />;
    return <span className="text-green-500">✓</span>;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-[hsl(var(--card))] p-4 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Xác nhận giao dịch</h2>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              Độ tin cậy:{" "}
              <span
                className={
                  confidencePct >= 80
                    ? "text-green-600"
                    : confidencePct >= 60
                    ? "text-yellow-600"
                    : "text-red-600"
                }
              >
                {confidencePct}%
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm hover:bg-[hsl(var(--muted))]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {/* Ảnh gốc */}
          <div>
            <p className="mb-1 text-xs font-medium">Ảnh gốc</p>
            {imageBase64 ? (
              <img
                src={imageBase64}
                alt="Ảnh giao dịch"
                className="max-h-64 w-full rounded-md border border-[hsl(var(--border))] object-contain"
              />
            ) : (
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                Không có ảnh (từ Shortcuts)
              </p>
            )}
          </div>

          {/* Form điền sẵn */}
          <div className="space-y-2">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-medium">
                Loại
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TransactionType)}
                className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-1.5 text-sm"
              >
                <option value="expense">Chi tiêu</option>
                <option value="income">Thu nhập</option>
                <option value="transfer">Chuyển khoản</option>
              </select>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-medium">
                Số tiền {fieldIcon("amount")}
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^\d]/g, "");
                  setAmount(
                    raw ? new Intl.NumberFormat("vi-VN").format(parseInt(raw, 10)) : ""
                  );
                }}
                className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-1.5 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-medium">
                Danh mục
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-1.5 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs font-medium">
                  Ngày {fieldIcon("date")}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-1 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs font-medium">
                  Giờ {fieldIcon("time")}
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-1 py-1.5 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-medium">
                Ngân hàng {fieldIcon("bank")}
              </label>
              <input
                type="text"
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-1.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 text-xs font-medium">Ghi chú</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-1.5 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-md border border-[hsl(var(--border))] px-3 py-2 text-sm font-medium hover:bg-[hsl(var(--muted))]"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded-md bg-[hsl(var(--primary))] px-3 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? "Đang lưu..." : "Lưu giao dịch"}
          </button>
        </div>
      </div>
    </div>
  );
}