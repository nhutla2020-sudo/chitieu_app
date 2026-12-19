"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  CarFront,
  ChevronDown,
  CreditCard,
  Delete,
  Ellipsis,
  Gamepad2,
  Gift,
  HeartPulse,
  House,
  Receipt,
  ShoppingBag,
  ShoppingBasket,
  StickyNote,
  TrendingUp,
  Utensils,
  Wallet,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { CategoryManager } from "@/components/settings/CategoryManager";
import { toDateKey } from "@/lib/format";
import { useWalletStore } from "@/lib/store/wallets";
import { useTransactionStore } from "@/lib/store/transactions";
import type { PaymentMethod, Transaction, TransactionInput, TransactionType, Wallet as WalletRecord } from "@/lib/types";
import type { Category } from "@/lib/ocr/categoryMapper";

interface TransactionFormProps {
  open: boolean;
  onClose: () => void;
  onSave: (input: TransactionInput) => void | Promise<void>;
  initial?: Transaction | null;
  defaultDate?: string;
}

const EXPENSE_IDS = new Set([
  "an_uong", "nha_o", "di_chuyen", "mua_sam", "giai_tri", "suc_khoe", "hoa_don", "chi_khac",
]);
const INCOME_IDS = new Set(["luong", "thuong", "dau_tu", "ban_hang", "hoan_tien", "thu_khac"]);

const CATEGORY_ICONS: Record<string, typeof Utensils> = {
  an_uong: Utensils,
  nha_o: House,
  di_chuyen: CarFront,
  mua_sam: ShoppingBag,
  giai_tri: Gamepad2,
  suc_khoe: HeartPulse,
  hoa_don: Receipt,
  chi_khac: Ellipsis,
  luong: BriefcaseBusiness,
  thuong: Gift,
  dau_tu: TrendingUp,
  ban_hang: ShoppingBasket,
  hoan_tien: CreditCard,
  thu_khac: Ellipsis,
};

const KEYPAD = ["1", "2", "3", "÷", "4", "5", "6", "×", "7", "8", "9", "−", "000", "0", "delete", "+"];

function nowTime(): string {
  const date = new Date();
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function getMethodForWallet(wallet?: WalletRecord): PaymentMethod {
  if (wallet?.type === "cash") return "cash";
  if (wallet?.type === "credit") return "card";
  if (wallet?.type === "bank") return "bank";
  if (wallet?.type === "ewallet") return "ewallet";
  return "cash";
}

function parseExpression(source: string): number | null {
  const expression = source.replace(/\s/g, "").replace(/[×x]/gi, "*").replace(/[÷]/g, "/").replace(/[−]/g, "-");
  if (!expression || !/^[\d.+*/-]+$/.test(expression)) return null;
  let index = 0;

  const parseNumber = (): number => {
    let sign = 1;
    if (expression[index] === "+" || expression[index] === "-") {
      if (expression[index] === "-") sign = -1;
      index += 1;
    }
    const start = index;
    while (index < expression.length && /[\d.]/.test(expression[index])) index += 1;
    const token = expression.slice(start, index);
    if (!token || (token.match(/\./g) ?? []).length > 1) throw new Error("Invalid number");
    return sign * Number(token);
  };

  const parseTerm = (): number => {
    let value = parseNumber();
    while (expression[index] === "*" || expression[index] === "/") {
      const operator = expression[index++];
      const next = parseNumber();
      if (operator === "/" && next === 0) throw new Error("Division by zero");
      value = operator === "*" ? value * next : value / next;
    }
    return value;
  };

  try {
    let value = parseTerm();
    while (index < expression.length) {
      const operator = expression[index++];
      if (operator !== "+" && operator !== "-") return null;
      const next = parseTerm();
      value = operator === "+" ? value + next : value - next;
    }
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function availableCategories(categories: Category[], type: TransactionType): Category[] {
  if (type === "transfer") return categories.filter((category) => category.id === "chuyen_khoan");
  const known = new Set([...EXPENSE_IDS, ...INCOME_IDS, "chuyen_khoan"]);
  return categories.filter((category) =>
    type === "expense"
      ? EXPENSE_IDS.has(category.id) || !known.has(category.id)
      : INCOME_IDS.has(category.id) || !known.has(category.id)
  );
}

export function TransactionForm({ open, onClose, onSave, initial, defaultDate }: TransactionFormProps) {
  const wallets = useWalletStore((state) => state.wallets);
  const loadWallets = useWalletStore((state) => state.load);
  const categories = useTransactionStore((state) => state.categories);
  const [type, setType] = useState<TransactionType>("expense");
  const [expression, setExpression] = useState("");
  const [category, setCategory] = useState("an_uong");
  const [date, setDate] = useState(defaultDate ?? toDateKey(new Date()));
  const [time, setTime] = useState(nowTime);
  const [note, setNote] = useState("");
  const [noteOpen, setNoteOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [walletId, setWalletId] = useState("");
  const [walletTouched, setWalletTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [keypadOpen, setKeypadOpen] = useState(true);

  const cashWalletId = wallets.find((wallet) => wallet.type === "cash")?.id ?? "";
  const currentCategories = useMemo(() => availableCategories(categories, type), [categories, type]);
  const total = parseExpression(expression);

  useEffect(() => {
    if (!open) return;
    loadWallets();
    setType(initial?.type ?? "expense");
    setExpression(initial ? String(initial.amount) : "");
    setCategory(initial?.category ?? "an_uong");
    setDate(initial?.date ?? defaultDate ?? toDateKey(new Date()));
    setTime(initial?.time ?? (initial ? "00:00" : nowTime()));
    setNote(initial?.note ?? "");
    setNoteOpen(Boolean(initial?.note));
    setCustomizeOpen(false);
    setWalletId(initial?.walletId ?? "");
    setWalletTouched(Boolean(initial?.walletId));
    setSaving(false);
    setError("");
  }, [open, initial, defaultDate, loadWallets]);

  useEffect(() => {
    if (open && !initial && !walletTouched && !walletId && cashWalletId) {
      setWalletId(cashWalletId);
    }
  }, [open, initial, walletId, walletTouched, cashWalletId]);

  useEffect(() => {
    if (currentCategories.length && !currentCategories.some((item) => item.id === category)) {
      setCategory(currentCategories[0].id);
    }
  }, [currentCategories, category]);

  function appendKey(key: string) {
    setError("");
    if (key === "delete") {
      setExpression((value) => value.slice(0, -1));
      return;
    }
    if (["+", "−", "×", "÷"].includes(key)) {
      setExpression((value) => {
        if (!value && key !== "−") return value;
        if (/[+−×÷]$/.test(value)) return `${value.slice(0, -1)}${key}`;
        return `${value}${key}`;
      });
      return;
    }
    setExpression((value) => `${value}${key}`);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!date) {
      setError("Vui lòng chọn ngày");
      return;
    }
    if (!time) {
      setError("Vui lòng chọn giờ");
      return;
    }
    if (total === null || !Number.isFinite(total)) {
      setError("Biểu thức chưa hợp lệ");
      return;
    }
    const amount = Math.round(total);
    if (amount <= 0 || !Number.isSafeInteger(amount)) {
      setError("Số tiền phải lớn hơn 0");
      return;
    }

    setSaving(true);
    try {
      const selectedWallet = wallets.find((wallet) => wallet.id === walletId);
      await onSave({
        type: legacyTransfer ? "transfer" : type,
        amount,
        category,
        date,
        time,
        note: note.trim() || undefined,
        method: initial?.method ?? getMethodForWallet(selectedWallet),
        walletId: walletId || undefined,
        source: initial?.source ?? "manual",
        confidence: initial?.confidence,
      });
      onClose();
    } catch (cause) {
      console.error(cause);
      setError("Không lưu được giao dịch. Thử lại nhé.");
    } finally {
      setSaving(false);
    }
  }

  const legacyTransfer = initial?.type === "transfer";

  return (
    <BottomSheet open={open} onClose={onClose} title={initial ? "Sửa giao dịch" : "Thêm giao dịch"}>
      <form onSubmit={handleSubmit} className="flex h-full min-h-0 flex-col px-4 pb-1">
        <div className="shrink-0 bg-[hsl(var(--card))] pb-2 pt-1">
          <label htmlFor="transaction-amount" className="mb-1 block text-[11px] font-bold tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
            BAO NHIÊU?
          </label>
          <div className="flex items-center rounded-[1.35rem] border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-4 transition focus-within:border-[#8DB8F0] focus-within:bg-[#8DB8F0]/10">
            <input
              id="transaction-amount"
              type="text"
              inputMode="none"
              autoComplete="off"
              value={expression}
              onChange={(event) => setExpression(event.target.value.replace(/[^\d.+*/×÷−-]/g, ""))}
              placeholder="0"
              className="min-w-0 flex-1 border-0 bg-transparent py-2.5 text-3xl font-bold tracking-tight outline-none focus:ring-0"
              aria-describedby="transaction-total-preview"
            />
            <span className="text-xl font-semibold text-slate-500">đ</span>
          </div>
          <p id="transaction-total-preview" className="mt-1 min-h-4 text-right text-xs text-slate-500">
            {total !== null && /[+−×÷]/.test(expression) ? `= ${new Intl.NumberFormat("vi-VN").format(Math.round(total))} đ` : " "}
          </p>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain py-1">
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))] p-1.5">
          {(["expense", "income"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setType(item)}
              className={`soft-press min-h-10 rounded-xl text-sm font-semibold transition ${
                type === item
                  ? item === "expense"
                    ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-md"
                    : "bg-emerald-100 text-emerald-900 shadow-md ring-1 ring-emerald-200"
                  : "text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
              }`}
            >
              {item === "expense" ? "Chi tiêu" : "Thu nhập"}
            </button>
          ))}
        </div>
        {legacyTransfer && (
          <p className="rounded-xl bg-[hsl(var(--accent))] px-3 py-2 text-xs text-[hsl(var(--accent-foreground))]">
            Giao dịch chuyển khoản cũ được giữ nguyên loại khi lưu.
          </p>
        )}
        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-bold tracking-[0.12em] text-[hsl(var(--muted-foreground))]">
              HẠNG MỤC {type === "expense" ? "CHI TIÊU" : "THU NHẬP"}
            </h3>
            <button
              type="button"
              onClick={() => setCustomizeOpen((value) => !value)}
              className="soft-press min-h-10 rounded-xl px-2 text-xs font-semibold text-[hsl(var(--primary-strong))] hover:bg-[hsl(var(--accent))]"
            >
              {customizeOpen ? "Ẩn tùy biến" : "+ Tùy biến"}
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {currentCategories.map((item) => {
              const Icon = CATEGORY_ICONS[item.id] ?? Ellipsis;
              const active = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  aria-pressed={active}
                  className={`soft-press flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-2 text-center transition ${
                    active
                      ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/8 text-[hsl(var(--primary-strong))] ring-1 ring-[hsl(var(--primary))]/25"
                      : "border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
                  }`}
                >
                  <Icon size={20} aria-hidden="true" />
                  <span className="line-clamp-2 text-[10px] font-medium leading-tight">
                    {item.id === "an_uong" ? "Ẩm thực / Ăn uống" : item.name}
                  </span>
                </button>
              );
            })}
          </div>
          {customizeOpen && (
            <div className="mt-3 max-h-44 overflow-y-auto rounded-2xl border border-slate-200 p-3 dark:border-slate-700">
              <CategoryManager />
            </div>
          )}
        </section>

        <div className="grid min-w-0 grid-cols-2 gap-2">
          <label className="block min-w-0 space-y-1 text-[11px] font-semibold text-[hsl(var(--muted-foreground))]">
            NGÀY
            <span className="relative flex min-h-12 min-w-0 items-center gap-2 overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]/65 px-3 text-sm shadow-sm transition focus-within:border-[#8DB8F0] focus-within:bg-[#8DB8F0]/10">
              <CalendarDays size={17} className="shrink-0 text-slate-500" />
              <span className="min-w-0 truncate">{date.split("-").reverse().join("/")}</span>
              <input type="date" value={date} onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} onChange={(event) => setDate(event.target.value)} aria-label="Ngày giao dịch" className="absolute inset-0 cursor-pointer opacity-0" />
            </span>
          </label>
          <label className="block min-w-0 space-y-1 text-[11px] font-semibold text-[hsl(var(--muted-foreground))]">
            GIỜ
            <span className="flex min-h-12 min-w-0 items-center gap-2 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]/65 px-3 text-sm shadow-sm transition focus-within:border-[#8DB8F0] focus-within:bg-[#8DB8F0]/10">
              <input type="time" value={time} onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} onChange={(event) => setTime(event.target.value)} aria-label="Giờ giao dịch (HH:mm)" className="w-full min-w-0 bg-transparent text-sm outline-none focus:ring-0" />
            </span>
          </label>
        </div>

        <label className="flex min-h-12 items-center gap-2 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]/65 px-3 shadow-sm">
          <Wallet size={17} className="shrink-0 text-slate-500" />
          <span className="shrink-0 text-xs font-medium text-slate-500">Ví / Tài khoản</span>
          <select
            value={walletId}
            onChange={(event) => {
              setWalletTouched(true);
              setWalletId(event.target.value);
            }}
            aria-label="Ví hoặc tài khoản giao dịch"
            onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} className="min-w-0 flex-1 appearance-none bg-transparent text-sm outline-none"
          >
            <option value="">Không chọn ví</option>
            {walletId && !wallets.some((wallet) => wallet.id === walletId) && (
              <option value={walletId}>Ví đã lưu</option>
            )}
            {wallets.map((wallet) => (
              <option key={wallet.id} value={wallet.id}>
                {wallet.name}
              </option>
            ))}
          </select>
          <ChevronDown size={15} className="shrink-0 text-slate-500" />
        </label>

        {noteOpen ? (
          <label className="flex items-start gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700">
            <StickyNote size={17} className="mt-1 shrink-0 text-slate-500" />
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Thêm ghi chú..."
              rows={2}
              onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} className="min-w-0 flex-1 resize-none bg-transparent text-sm outline-none"
            />
          </label>
        ) : (
          <button
            type="button"
            onClick={() => setNoteOpen(true)}
            className="soft-press flex min-h-10 items-center gap-2 self-start rounded-xl px-2 text-sm font-medium text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))]"
          >
            <StickyNote size={17} /> + Thêm ghi chú
          </button>
        )}

        </div>

        <div className="shrink-0 space-y-1.5 border-t border-[hsl(var(--border))] bg-[hsl(var(--card))] pt-2">
        <div className="grid grid-cols-4 gap-1.5">
          {keypadOpen && KEYPAD.map((key) => {
            const isOperator = ["÷", "×", "−", "+"].includes(key);
            const isDelete = key === "delete";
            return (
              <button
                key={key}
                type="button"
                onClick={() => appendKey(key)}
                aria-label={isDelete ? "Xóa ký tự cuối" : key}
                className={`soft-press flex min-h-10 items-center justify-center rounded-xl text-lg font-semibold transition ${
                  isOperator
                    ? "border border-[hsl(var(--primary))]/20 bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"
                    : isDelete
                    ? "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-200"
                    : "bg-[hsl(var(--muted))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--border))]"
                }`}
              >
                {isDelete ? <Delete size={20} /> : key}
              </button>
            );
          })}
        </div>

        {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="gradient-primary soft-press min-h-12 w-full rounded-2xl px-4 text-base font-bold text-white shadow-lg shadow-blue-950/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Đang lưu..." : type === "income" ? "Lưu Thu Nhập" : "Lưu Chi Tiêu"}
        </button>
        </div>
      </form>
    </BottomSheet>
  );
}
