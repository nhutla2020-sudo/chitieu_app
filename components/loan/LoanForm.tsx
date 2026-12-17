"use client";

import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarDays } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { toDateKey } from "@/lib/format";
import type { LoanDirection, LoanRecord } from "@/lib/types";

interface LoanFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (loan: Omit<LoanRecord, "id" | "createdAt"> | LoanRecord) => void | Promise<void>;
  initial?: LoanRecord | null;
}

const inputClass = "w-full rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-3 py-3 text-sm text-[hsl(var(--foreground))] outline-none transition focus:border-[hsl(var(--primary))] focus:ring-4 focus:ring-[hsl(var(--primary))]/10";

export function LoanForm({ open, onClose, onSave, initial }: LoanFormProps) {
  const [direction, setDirection] = useState<LoanDirection>("lent");
  const [person, setPerson] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(toDateKey(new Date()));
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState<"open" | "settled">("open");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setDirection(initial?.direction ?? "lent");
    setPerson(initial?.person ?? "");
    setAmount(initial ? String(initial.amount) : "");
    setDate(initial?.date ?? toDateKey(new Date()));
    setDueDate(initial?.dueDate ?? "");
    setNote(initial?.note ?? "");
    setStatus(initial?.status ?? "open");
    setSaving(false);
    setError("");
  }, [open, initial]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsedAmount = Number(amount.replace(/[^\d]/g, ""));
    if (!person.trim()) return setError("Nhập tên người liên quan");
    if (!Number.isSafeInteger(parsedAmount) || parsedAmount <= 0) return setError("Số tiền phải lớn hơn 0");
    if (!date || (dueDate && dueDate < date)) return setError("Ngày đến hạn cần bằng hoặc sau ngày giao dịch");

    setSaving(true);
    try {
      await onSave({
        ...(initial ? { id: initial.id, createdAt: initial.createdAt } : {}),
        direction,
        person: person.trim(),
        amount: parsedAmount,
        date,
        dueDate: dueDate || undefined,
        note: note.trim() || undefined,
        status,
      });
      onClose();
    } catch (cause) {
      console.error(cause);
      setError("Không lưu được khoản mượn. Thử lại nhé.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet open={open} onClose={onClose} title={initial ? "Sửa khoản mượn" : "Thêm khoản mượn"}>
      <form onSubmit={submit} className="space-y-4 px-4 pb-5">
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-1.5">
          {(["lent", "borrowed"] as const).map((value) => {
            const selected = direction === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setDirection(value)}
                className={`soft-press flex min-h-12 items-center justify-center gap-2 rounded-xl text-sm font-semibold ${selected ? "bg-[hsl(var(--primary))] text-white shadow-md" : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"}`}
              >
                {value === "lent" ? <ArrowUpRight size={17} /> : <ArrowDownLeft size={17} />}
                {value === "lent" ? "Cho mượn" : "Đi mượn"}
              </button>
            );
          })}
        </div>

        <label className="block space-y-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
          NGƯỜI LIÊN QUAN
          <input value={person} onChange={(event) => setPerson(event.target.value)} placeholder="Tên người" className={inputClass} autoFocus />
        </label>
        <label className="block space-y-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
          SỐ TIỀN
          <div className="flex items-center rounded-2xl border-2 border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-3 transition focus-within:border-[hsl(var(--primary))] focus-within:ring-4 focus-within:ring-[hsl(var(--primary))]/10">
            <input inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ""))} placeholder="0" className="min-w-0 flex-1 bg-transparent py-3 text-3xl font-bold text-[hsl(var(--foreground))] outline-none" />
            <span className="text-sm font-semibold text-slate-500">đ</span>
          </div>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
            NGÀY
            <span className="relative block">
              <CalendarDays size={16} className="pointer-events-none absolute left-3 top-3.5 text-slate-500" />
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className={`${inputClass} pl-9`} />
            </span>
          </label>
          <label className="block space-y-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
            ĐẾN HẠN
            <input type="date" value={dueDate} min={date} onChange={(event) => setDueDate(event.target.value)} className={inputClass} />
          </label>
        </div>
        <label className="block space-y-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
          TRẠNG THÁI
          <select value={status} onChange={(event) => setStatus(event.target.value as "open" | "settled")} className={inputClass}>
            <option value="open">Chưa tất toán</option>
            <option value="settled">Đã tất toán</option>
          </select>
        </label>
        <label className="block space-y-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
          GHI CHÚ
          <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} placeholder="Tùy chọn" className={`${inputClass} resize-none`} />
        </label>
        {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}
        <button type="submit" disabled={saving} className="gradient-primary soft-press min-h-14 w-full rounded-2xl text-base font-bold text-white shadow-lg shadow-blue-950/20 disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? "Đang lưu..." : initial ? "Lưu thay đổi" : "Lưu khoản mượn"}
        </button>
      </form>
    </BottomSheet>
  );
}
