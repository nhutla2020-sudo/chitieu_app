"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, ChevronDown, Delete, Wallet } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { formatVND } from "@/lib/format";
import { useWalletStore } from "@/lib/store/wallets";
import type { MonthlyBill } from "@/lib/types";

interface MonthlyBillFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (bill: Omit<MonthlyBill, "id" | "createdAt"> | MonthlyBill) => void | Promise<void>;
  initial?: MonthlyBill | null;
}

const SUGGESTIONS = ["Tiền điện", "Tiền nước", "Tiền nhà", "Internet", "Apple Music", "Netflix"];
const KEYPAD = ["1", "2", "3", "+", "4", "5", "6", "−", "7", "8", "9", "×", "000", "0", "delete", "÷"];

function currentMonthKey(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function evaluateExpression(source: string): number | null {
  const expression = source.replace(/\s/g, "").replace(/[×x]/gi, "*").replace(/÷/g, "/").replace(/−/g, "-");
  if (!expression || !/^[\d.+*/-]+$/.test(expression)) return null;

  let index = 0;
  function number(): number {
    let sign = 1;
    if (expression[index] === "-" || expression[index] === "+") {
      if (expression[index] === "-") sign = -1;
      index += 1;
    }
    const start = index;
    while (index < expression.length && /[\d.]/.test(expression[index])) index += 1;
    const token = expression.slice(start, index);
    if (!token || (token.match(/\./g) ?? []).length > 1) throw new Error("Invalid amount");
    return sign * Number(token);
  }
  function term(): number {
    let value = number();
    while (expression[index] === "*" || expression[index] === "/") {
      const operator = expression[index++];
      const next = number();
      if (operator === "/" && next === 0) throw new Error("Division by zero");
      value = operator === "*" ? value * next : value / next;
    }
    return value;
  }

  try {
    let value = term();
    while (index < expression.length) {
      const operator = expression[index++];
      if (operator !== "+" && operator !== "-") return null;
      const next = term();
      value = operator === "+" ? value + next : value - next;
    }
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function MonthlyBillForm({ open, onClose, onSave, initial }: MonthlyBillFormProps) {
  const wallets = useWalletStore((state) => state.wallets);
  const loadWallets = useWalletStore((state) => state.load);
  const [title, setTitle] = useState("");
  const [expression, setExpression] = useState("");
  const [month, setMonth] = useState(currentMonthKey);
  const [paymentDay, setPaymentDay] = useState("1");
  const [walletId, setWalletId] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [keypadOpen, setKeypadOpen] = useState(true);
  const total = evaluateExpression(expression);

  useEffect(() => {
    if (!open) return;
    void loadWallets();
    setTitle(initial?.title ?? "");
    setExpression(initial ? String(initial.total) : "");
    setMonth(initial?.month ?? currentMonthKey());
    setPaymentDay(String(initial?.paymentDay ?? 1));
    setWalletId(initial?.walletId ?? "");
    setNote(initial?.note ?? "");
    setSaving(false);
    setError("");
  }, [open, initial, loadWallets]);

  function pressKey(key: string) {
    setExpression((current) => {
      if (key === "delete") return current.slice(0, -1);
      if (["+", "−", "×", "÷"].includes(key)) {
        if (!current && key !== "−") return current;
        if (/[+−×÷]$/.test(current)) return `${current.slice(0, -1)}${key}`;
      }
      if (key === "." && /(?:^|[+−×÷])\d*\.\d*$/.test(current)) return current;
      return `${current}${key}`;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return setError("Nhập tên hóa đơn");
    if (total === null || !Number.isFinite(total) || total <= 0 || !Number.isSafeInteger(Math.round(total))) {
      return setError("Nhập số tiền hợp lệ, lớn hơn 0");
    }
    if (!month) return setError("Chọn tháng bắt đầu thanh toán");
    const dueDay = Number(paymentDay);
    if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) return setError("Ngày thanh toán cần từ 1 đến 31");

    setSaving(true);
    setError("");
    try {
      await onSave({
        ...(initial ? { id: initial.id, createdAt: initial.createdAt } : {}),
        title: title.trim(),
        month,
        paymentDay: dueDay,
        ...(initial?.reminderDays !== undefined ? { reminderDays: initial.reminderDays } : {}),
        walletId: walletId || undefined,
        total: Math.round(total),
        // Preserve legacy item data when editing old records.
        items: initial?.items ?? [],
        discount: initial?.discount ?? 0,
        note: note.trim() || undefined,
      });
      onClose();
    } catch (cause) {
      console.error(cause);
      setError("Không lưu được hóa đơn. Thử lại nhé.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass = "w-full min-h-10 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-3 py-2 text-sm text-[hsl(var(--foreground))] outline-none transition focus:border-[hsl(var(--primary))] focus:ring-0";
  const selectedWallet = wallets.find((wallet) => wallet.id === walletId);

  return (
    <BottomSheet open={open} onClose={onClose} title={initial ? "Sửa hóa đơn định kỳ" : "Thêm hóa đơn hàng tháng"}>
      <form onSubmit={submit} className="flex h-full min-h-0 flex-col px-4 pb-1">
        <div className="shrink-0 space-y-1 bg-[hsl(var(--card))] pb-2 pt-1">
        <label className="block space-y-1 text-[11px] font-bold tracking-[0.12em] text-[hsl(var(--muted-foreground))]">
          TÊN HÓA ĐƠN
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ví dụ: Tiền điện" onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} className={inputClass} />
        </label>

        <div className="no-scrollbar flex gap-2 overflow-x-auto py-0.5">
          {SUGGESTIONS.map((suggestion) => (
            <button key={suggestion} type="button" onClick={() => setTitle(suggestion)} className={`soft-press min-h-8 shrink-0 rounded-full border px-3 text-[11px] font-semibold transition ${title === suggestion ? "border-[hsl(var(--primary))] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]" : "border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--muted-foreground))] hover:border-[hsl(var(--primary))]/50 hover:text-[hsl(var(--primary-strong))]"}`}>
              {suggestion}
            </button>
          ))}
        </div>

        <div className="shrink-0">
          <label htmlFor="monthly-bill-amount" className="mb-0.5 block text-[11px] font-bold tracking-[0.14em] text-[hsl(var(--muted-foreground))]">BAO NHIÊU?</label>
          <div className="flex items-center rounded-[1.2rem] border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-4 transition focus-within:border-[#8DB8F0] focus-within:bg-[#8DB8F0]/10">
            <input
              id="monthly-bill-amount"
              type="text"
              inputMode="none"
              value={expression}
              onChange={(event) => setExpression(event.target.value.replace(/[^\d.+*/×÷−-]/g, ""))}
              placeholder="0"
              onFocus={() => setKeypadOpen(true)} className="min-w-0 flex-1 border-0 bg-transparent py-2 text-2xl font-bold tracking-tight outline-none focus:ring-0"
            />
            <span className="text-xl font-semibold text-slate-500">đ</span>
          </div>
          <p className="mt-0.5 min-h-3 text-right text-[11px] text-slate-500">{total !== null && /[+−×÷]/.test(expression) ? `= ${formatVND(Math.round(total))}` : " "}</p>
        </div>
        </div>

        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain py-1">
        <section className="surface-card space-y-1.5 rounded-2xl p-2">
          <h3 className="text-[10px] font-bold tracking-[0.12em] text-[hsl(var(--muted-foreground))]">LỊCH THANH TOÁN HÀNG THÁNG</h3>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
              BẮT ĐẦU TỪ THÁNG
              <span className="relative block">
                <CalendarDays size={17} className="pointer-events-none absolute left-3 top-3.5 text-slate-500" />
                <input type="month" value={month} onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} onChange={(event) => setMonth(event.target.value)} className={`${inputClass} pl-10`} />
              </span>
            </label>
            <label className="space-y-1 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
              NGÀY ĐẾN HẠN
              <input type="number" min="1" max="31" value={paymentDay} onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} onChange={(event) => setPaymentDay(event.target.value)} className={inputClass} />
            </label>
          </div>
        </section>

        <label className="flex min-h-10 items-center gap-2 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]/60 px-3 shadow-sm">
          <Wallet size={17} className="shrink-0 text-slate-500" />
          <span className="shrink-0 text-xs font-medium text-[hsl(var(--muted-foreground))]">Ví / Tài khoản</span>
          <select value={walletId} onChange={(event) => setWalletId(event.target.value)} aria-label="Ví hoặc tài khoản thanh toán" className="min-w-0 flex-1 appearance-none bg-transparent text-sm outline-none">
            <option value="">Không chọn ví</option>
            {walletId && !wallets.some((wallet) => wallet.id === walletId) && <option value={walletId}>Ví đã lưu</option>}
            {wallets.map((wallet) => <option key={wallet.id} value={wallet.id}>{wallet.name}</option>)}
          </select>
          <ChevronDown size={15} className="shrink-0 text-slate-500" />
        </label>
        {selectedWallet && <p className="-mt-3 text-xs text-slate-500">Thanh toán từ {selectedWallet.name}</p>}

        <label className="block space-y-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))]">
          GHI CHÚ <span className="font-normal">(tùy chọn)</span>
          <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={1} placeholder="Thêm ghi chú..." onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} className={`${inputClass} resize-none`} />
        </label>
        </div>

        <div className="shrink-0 space-y-1 border-t border-[hsl(var(--border))] bg-[hsl(var(--card))] pt-2">
          <div className="grid grid-cols-4 gap-1" aria-label="Bàn phím số">
            {keypadOpen && KEYPAD.map((key) => {
              const isOperator = ["+", "−", "×", "÷"].includes(key);
              const isDelete = key === "delete";
              return (
                <button key={key} type="button" onClick={() => pressKey(key)} aria-label={isDelete ? "Xóa ký tự cuối" : key} className={`soft-press flex min-h-11 items-center justify-center rounded-xl text-base font-semibold ${isOperator ? "border border-[hsl(var(--primary))]/20 bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]" : isDelete ? "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-200" : "bg-[hsl(var(--muted))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--border))]"}`}>
                  {isDelete ? <Delete size={18} /> : key}
                </button>
              );
            })}
          </div>

          {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}
          <button type="submit" disabled={saving} className="gradient-primary soft-press min-h-11 w-full rounded-2xl px-4 text-sm font-bold text-white shadow-lg shadow-blue-950/10 disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? "Đang lưu..." : "Lưu hóa đơn"}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
