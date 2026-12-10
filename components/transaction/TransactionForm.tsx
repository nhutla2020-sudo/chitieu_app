"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { toDateKey } from "@/lib/format";
import { useWalletStore } from "@/lib/store/wallets";
import { useTransactionStore } from "@/lib/store/transactions"; // ✅ Import store
import { Portal } from "@/components/ui/Portal";
import type {
  Transaction,
  TransactionInput,
  TransactionType,
  PaymentMethod,
} from "@/lib/types";

interface TransactionFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (input: TransactionInput) => void | Promise<void>;
  initial?: Transaction | null;
  defaultDate?: string;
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
  const wallets = useWalletStore((s) => s.wallets);
  const loadWallets = useWalletStore((s) => s.load);
  
  // ✅ Lấy danh sách danh mục động từ Store
  const categories = useTransactionStore((s) => s.categories);

  const modalRef = useRef<HTMLDivElement>(null);

  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState("");
  // ✅ Đặt danh mục mặc định là danh mục đầu tiên trong store (phòng trường hợp mảng rỗng)
  const [category, setCategory] = useState(categories[0]?.id || "an_uong"); 
  const [date, setDate] = useState(initial?.date ?? defaultDate ?? toDateKey(new Date()));
  const [time, setTime] = useState(nowTime());
  const [note, setNote] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [bank, setBank] = useState("");
  const [walletId, setWalletId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Scroll modal lên đầu mỗi khi mở
  useEffect(() => {
    if (open && modalRef.current) {
      modalRef.current.scrollTop = 0;
    }
  }, [open]);

  // Reset form khi mở/sửa
  useEffect(() => {
    if (!open) return;
    loadWallets();
    if (initial) {
      setType(initial.type);
      setAmount(String(initial.amount));
      setCategory(initial.category);
      setDate(initial.date);
      setTime(initial.time);
      setNote(initial.note ?? "");
      setMethod(initial.method);
      setBank(initial.bank ?? "");
      setWalletId(initial.walletId ?? "");
    } else {
      setType("expense");
      setAmount("");
      setCategory(categories[0]?.id || "an_uong"); // ✅ Reset về danh mục đầu tiên
      setDate(defaultDate ?? toDateKey(new Date()));
      setTime(nowTime());
      setNote("");
      setMethod("cash");
      setBank("");
      setWalletId("");
    }
    setError("");
  }, [open, initial, defaultDate, loadWallets, categories]);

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
        walletId: walletId || undefined,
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

  function handleAmountChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/[^\d]/g, "");
    if (!raw) {
      setAmount("");
      return;
    }
    setAmount(new Intl.NumberFormat("vi-VN").format(parseInt(raw, 10)));
  }

  const inputClass =
    "w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--primary))] focus:outline-none";

  const dateTimeInputClass =
    "w-full min-w-0 box-border rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-2 py-2 text-sm text-[hsl(var(--foreground))] focus:border-[hsl(var(--primary))] focus:outline-none";

  const labelClass =
    "mb-1 block text-xs font-medium text-[hsl(var(--muted-foreground))]";

  return (
    <Portal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          ref={modalRef}
          className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-[hsl(var(--card))] p-4 text-[hsl(var(--foreground))] shadow-xl"
          onClick={(e) => e.stopPropagation()}
          style={{ scrollbarWidth: "thin" }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[hsl(var(--foreground))]">
              {initial ? "Sửa giao dịch" : "Thêm giao dịch"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))]"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className={labelClass}>Loại</label>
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
                        : "border-[hsl(var(--border))] bg-[hsl(var(--background))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]",
                    ].join(" ")}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelClass}>Số tiền</label>
              <input
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={handleAmountChange}
                placeholder="0"
                className="w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-base font-semibold text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--primary))] focus:outline-none"
                required
              />
            </div>

            <div>
              <label className={labelClass}>Danh mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                {/* ✅ Render danh sách động từ Store */}
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="min-w-0 flex flex-col">
                <label className={labelClass}>Ngày</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`${dateTimeInputClass} appearance-none w-full min-w-0`}
                  required
                />
              </div>
              <div className="min-w-0 flex flex-col">
                <label className={labelClass}>Giờ</label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={`${dateTimeInputClass} appearance-none w-full min-w-0`}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Phương thức</label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className={inputClass}
              >
                {METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {method === "bank" && (
              <div>
                <label className={labelClass}>Ngân hàng</label>
                <input
                  type="text"
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  placeholder="VCB, TCB, MB..."
                  className={inputClass}
                />
              </div>
            )}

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
                placeholder="Ví dụ: Ăn trưa với khách"
                rows={2}
                className={inputClass}
              />
            </div>

            {error && (
              <p className="rounded-md bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">
                {error}
              </p>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm font-medium text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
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