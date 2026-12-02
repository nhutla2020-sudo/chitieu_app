"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, X } from "lucide-react";
import type { ParseResult } from "@/lib/ocr/parser";
import { CATEGORIES } from "@/lib/ocr/categoryMapper";
import { useWalletStore } from "@/lib/store/wallets";
import { Portal } from "@/components/ui/Portal";
import type {
  TransactionInput,
  TransactionType,
  PaymentMethod,
} from "@/lib/types";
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
  const wallets = useWalletStore((s) => s.wallets);
  const loadWallets = useWalletStore((s) => s.load);

  const modalRef = useRef<HTMLDivElement>(null);

  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("khac");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("bank");
  const [bank, setBank] = useState("");
  const [walletId, setWalletId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && modalRef.current) {
      modalRef.current.scrollTop = 0;
    }
  }, [open]);

  useEffect(() => {
    if (!open || !result) return;
    loadWallets();
    setType(result.type);
    setAmount(result.amount ? String(result.amount) : "");
    setCategory(result.category);
    setDate(result.date);
    setTime(result.time);
    setNote(result.note);
    setMethod("bank");
    setBank(result.bank ?? "");
    setWalletId("");
  }, [open, result, loadWallets]);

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
          walletId: walletId || undefined,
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
    if (missing.has(name))
      return <AlertTriangle size={12} className="text-yellow-500" />;
    return <Check size={12} className="text-green-500" />;
  }

  const inputClass =
    "w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-1.5 text-sm text-[hsl(var(--foreground))] focus:border-[hsl(var(--primary))] focus:outline-none";

  const labelClass =
    "mb-1 flex items-center gap-1 text-xs font-medium text-[hsl(var(--muted-foreground))]";

  return (
    <Portal>
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-[hsl(var(--card))] p-4 text-[hsl(var(--foreground))] shadow-xl"
        onClick={(e) => e.stopPropagation()}
        style={{ scrollbarWidth: "thin" }}
      >
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[hsl(var(--foreground))]">
              Xác nhận giao dịch
            </h2>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              Độ tin cậy:{" "}
              <span
                className={
                  confidencePct >= 80
                    ? "!text-green-600"
                    : confidencePct >= 60
                    ? "!text-yellow-600"
                    : "!text-red-600"
                }
              >
                {confidencePct}%
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs font-medium text-[hsl(var(--muted-foreground))]">
              Ảnh gốc
            </p>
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

          <div className="space-y-2">
            <div>
              <label className={labelClass}>Loại</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as TransactionType)}
                className={inputClass}
              >
                <option value="expense">Chi tiêu</option>
                <option value="income">Thu nhập</option>
                <option value="transfer">Chuyển khoản</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>
                Số tiền {fieldIcon("amount")}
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
                className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-1.5 text-sm font-semibold text-[hsl(var(--foreground))]"
              />
            </div>

            <div>
              <label className={labelClass}>Danh mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <div className="min-w-0">
                <label className={labelClass}>
                  Ngày {fieldIcon("date")}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-w-0 box-border rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-1 py-1.5 text-xs text-[hsl(var(--foreground))]"
                />
              </div>
              <div className="min-w-0">
                <label className={labelClass}>
                  Giờ {fieldIcon("time")}
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full min-w-0 box-border rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-1 py-1.5 text-xs text-[hsl(var(--foreground))]"
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>
                Ngân hàng {fieldIcon("bank")}
              </label>
              <input
                type="text"
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Ví / Tài khoản</label>
              <select
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Không chọn --</option>
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Ghi chú</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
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
    </Portal>
  );
}