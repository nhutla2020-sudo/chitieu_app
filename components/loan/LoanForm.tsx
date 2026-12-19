"use client";

import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, Delete } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { toDateKey } from "@/lib/format";
import type { LoanDirection, LoanRecord } from "@/lib/types";

interface LoanFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (loan: Omit<LoanRecord, "id" | "createdAt"> | LoanRecord) => void | Promise<void>;
  initial?: LoanRecord | null;
}

const inputClass = "w-full min-w-0 min-h-10 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-2 py-1.5 text-sm text-[hsl(var(--foreground))] outline-none transition focus:border-[#8DB8F0] focus:bg-[#8DB8F0]/10 focus:ring-0";
const KEYPAD = ["1", "2", "3", "÷", "4", "5", "6", "×", "7", "8", "9", "−", "000", "0", "delete", "+"] as const;

function parseAmount(source: string): number {
  const tokens = source.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  if (!tokens || !/^[\d.+*/-]+$/.test(tokens)) return NaN;
  let index = 0;
  const number = () => {
    let sign = 1;
    if (tokens[index] === "+" || tokens[index] === "-") {
      if (tokens[index++] === "-") sign = -1;
    }
    const start = index;
    while (index < tokens.length && /[\d.]/.test(tokens[index])) index++;
    const value = tokens.slice(start, index);
    if (!value || (value.match(/\./g) ?? []).length > 1) throw new Error("Invalid number");
    return sign * Number(value);
  };
  const term = () => {
    let value = number();
    while (tokens[index] === "*" || tokens[index] === "/") {
      const operator = tokens[index++];
      const next = number();
      if (operator === "/" && next === 0) throw new Error("Division by zero");
      value = operator === "*" ? value * next : value / next;
    }
    return value;
  };
  try {
    let value = term();
    while (index < tokens.length) {
      const operator = tokens[index++];
      if (operator !== "+" && operator !== "-") return NaN;
      const next = term();
      value = operator === "+" ? value + next : value - next;
    }
    return value;
  } catch {
    return NaN;
  }
}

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
  const [keypadOpen, setKeypadOpen] = useState(true);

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
    setKeypadOpen(true);
  }, [open, initial]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsedAmount = parseAmount(amount);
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
      <form onSubmit={submit} className="flex h-full min-h-0 flex-col px-4 pb-1">
        <label className="block shrink-0 space-y-1 bg-[hsl(var(--card))] pb-2 pt-1 text-[11px] font-semibold text-[hsl(var(--muted-foreground))]">
          SỐ TIỀN
          <div className="flex items-center rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-3 transition focus-within:border-[#8DB8F0] focus-within:bg-[#8DB8F0]/10">
            <input inputMode="none" value={amount} onFocus={() => setKeypadOpen(true)} onChange={(event) => setAmount(event.target.value.replace(/[^\d.+*/×÷−-]/g, ""))} placeholder="0" className="min-w-0 flex-1 bg-transparent py-2 text-2xl font-bold text-[hsl(var(--foreground))] outline-none focus:ring-0" aria-label="Số tiền" />
            <span className="text-sm font-semibold text-slate-500">đ</span>
          </div>
        </label>

        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain py-1">
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-1.5">
          {(["lent", "borrowed"] as const).map((value) => {
            const selected = direction === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => setDirection(value)}
              className={`soft-press flex min-h-10 items-center justify-center gap-2 rounded-xl text-sm font-semibold ${selected ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-md" : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"}`}
              >
                {value === "lent" ? <ArrowUpRight size={17} /> : <ArrowDownLeft size={17} />}
                {value === "lent" ? "Cho mượn" : "Đi mượn"}
              </button>
            );
          })}
        </div>

        <label className="block space-y-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
          NGƯỜI LIÊN QUAN
          <input value={person} onChange={(event) => setPerson(event.target.value)} placeholder="Tên người" onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} className={inputClass} />
        </label>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
          <label className="block space-y-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
            NGÀY
            <span className="relative block h-10 w-full min-w-0 box-border overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 transition focus-within:border-[#8DB8F0] focus-within:bg-[#8DB8F0]/10">
              <CalendarDays size={14} className="pointer-events-none absolute left-3 top-3 text-slate-500" />
              <span className="pointer-events-none flex h-full min-w-0 items-center overflow-hidden pl-9 text-xs text-[hsl(var(--foreground))]">{date.split("-").reverse().join("/")}</span>
              <input type="date" value={date} onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} onChange={(event) => setDate(event.target.value)} aria-label="Ngày giao dịch" className="absolute inset-0 z-10 box-border h-full w-full min-w-0 max-w-full cursor-pointer overflow-hidden opacity-0" />
            </span>
          </label>
          <label className="block min-w-0 space-y-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
            ĐẾN HẠN
            <span className="relative block h-10 w-full min-w-0 box-border overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 transition focus-within:border-[#8DB8F0] focus-within:bg-[#8DB8F0]/10">
              <span className={`pointer-events-none flex h-full min-w-0 items-center overflow-hidden px-2 text-xs ${dueDate ? "text-[hsl(var(--foreground))]" : "text-[hsl(var(--muted-foreground))]"}`}>{dueDate ? dueDate.split("-").reverse().join("/") : "Chọn ngày"}</span>
              <input type="date" value={dueDate} min={date} onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} onChange={(event) => setDueDate(event.target.value)} aria-label="Ngày đến hạn" className="absolute inset-0 z-10 box-border h-full w-full min-w-0 max-w-full cursor-pointer overflow-hidden opacity-0" />
            </span>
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
          <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={1} placeholder="Tùy chọn" onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} className={`${inputClass} resize-none`} />
        </label>
        </div>

        <div className="shrink-0 border-t border-[hsl(var(--border))] bg-[hsl(var(--card))] pt-2">
        {keypadOpen && <div className="mb-2 grid grid-cols-4 gap-1" aria-label="Bàn phím số">{KEYPAD.map((key) => <button key={key} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => setAmount((current) => { if (key === "delete") return current.slice(0, -1); if (/[+−×÷]/.test(key)) return !current || /[+−×÷]$/.test(current) ? current : `${current}${key}`; return `${current}${key}`; })} aria-label={key === "delete" ? "Xóa ký tự cuối" : key} className="soft-press flex min-h-11 items-center justify-center rounded-xl bg-[hsl(var(--muted))] text-base font-semibold text-[hsl(var(--foreground))]">{key === "delete" ? <Delete size={17} /> : key}</button>)}</div>}
        {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}
        <button type="submit" disabled={saving} className="gradient-primary soft-press min-h-11 w-full rounded-2xl text-sm font-bold text-white shadow-lg shadow-blue-950/10 disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? "Đang lưu..." : initial ? "Lưu thay đổi" : "Lưu khoản mượn"}
        </button>
        </div>
      </form>
    </BottomSheet>
  );
}
