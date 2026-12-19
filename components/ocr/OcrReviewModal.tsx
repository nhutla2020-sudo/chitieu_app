"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CarFront,
  Check,
  ChevronDown,
  Ellipsis,
  Gamepad2,
  HeartPulse,
  House,
  LoaderCircle,
  Receipt,
  ShoppingBag,
  StickyNote,
  Utensils,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useTransactionStore } from "@/lib/store/transactions";
import { useWalletStore } from "@/lib/store/wallets";
import type { Category } from "@/lib/ocr/categoryMapper";
import type { ParseResult } from "@/lib/ocr/parser";
import type { PaymentMethod, TransactionInput, Wallet as WalletRecord } from "@/lib/types";

interface OcrReviewModalProps {
  open: boolean;
  result: ParseResult | null;
  imageBase64: string | null;
  onClose: () => void;
  onSave: (input: TransactionInput, imageBase64: string) => Promise<void>;
}

const INCOME_IDS = new Set(["luong", "thuong", "dau_tu", "ban_hang", "hoan_tien", "thu_khac"]);
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  an_uong: Utensils,
  nha_o: House,
  di_chuyen: CarFront,
  mua_sam: ShoppingBag,
  giai_tri: Gamepad2,
  suc_khoe: HeartPulse,
  hoa_don: Receipt,
  chi_khac: Ellipsis,
};
const KEYPAD = ["1", "2", "3", "÷", "4", "5", "6", "×", "7", "8", "9", "−", "000", "0", "delete", "+"];

function getMethodForWallet(wallet?: WalletRecord): PaymentMethod {
  if (wallet?.type === "cash") return "cash";
  if (wallet?.type === "credit") return "card";
  if (wallet?.type === "bank") return "bank";
  if (wallet?.type === "ewallet") return "ewallet";
  return "other";
}

function evaluateExpression(source: string): number | null {
  const expression = source.replace(/\s/g, "").replace(/[×x]/gi, "*").replace(/÷/g, "/").replace(/−/g, "-");
  if (!expression || !/^[\d.+*/-]+$/.test(expression)) return null;
  let index = 0;

  const readNumber = (): number => {
    let sign = 1;
    if (expression[index] === "-" || expression[index] === "+") {
      if (expression[index] === "-") sign = -1;
      index += 1;
    }
    const start = index;
    while (index < expression.length && /[\d.]/.test(expression[index])) index += 1;
    const token = expression.slice(start, index);
    if (!token || (token.match(/\./g) ?? []).length > 1) throw new Error("Invalid number");
    return sign * Number(token);
  };

  const readTerm = (): number => {
    let value = readNumber();
    while (expression[index] === "*" || expression[index] === "/") {
      const operator = expression[index++];
      const next = readNumber();
      if (operator === "/" && next === 0) throw new Error("Division by zero");
      value = operator === "*" ? value * next : value / next;
    }
    return value;
  };

  try {
    let value = readTerm();
    while (index < expression.length) {
      const operator = expression[index++];
      if (operator !== "+" && operator !== "-") return null;
      const next = readTerm();
      value = operator === "+" ? value + next : value - next;
    }
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

function getCategories(categories: Category[], income: boolean): Category[] {
  const knownIds = new Set([...INCOME_IDS, "an_uong", "nha_o", "di_chuyen", "mua_sam", "hoa_don", "giai_tri", "suc_khoe", "chi_khac", "chuyen_khoan"]);
  return categories.filter((item) => income
    ? INCOME_IDS.has(item.id) || !knownIds.has(item.id)
    : !INCOME_IDS.has(item.id) && item.id !== "chuyen_khoan");
}

export function OcrReviewModal({ open, result, imageBase64, onClose, onSave }: OcrReviewModalProps) {
  const categories = useTransactionStore((state) => state.categories);
  const wallets = useWalletStore((state) => state.wallets);
  const loadWallets = useWalletStore((state) => state.load);
  const [type, setType] = useState<"expense" | "income">("expense");
  const [expression, setExpression] = useState("");
  const [category, setCategory] = useState("chi_khac");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [walletId, setWalletId] = useState("");
  const [walletTouched, setWalletTouched] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [keypadOpen, setKeypadOpen] = useState(true);
  const [saving, setSaving] = useState(false);
  const currentCategories = useMemo(() => getCategories(categories, type === "income"), [categories, type]);
  const total = evaluateExpression(expression);
  const missing = useMemo(() => new Set(result?.missingFields ?? []), [result]);
  const confidencePct = Math.round((result?.confidence ?? 0) * 100);
  const cashWalletId = wallets.find((wallet) => wallet.type === "cash")?.id ?? "";

  useEffect(() => {
    if (!open || !result) return;
    void loadWallets();
    setType(result.type === "income" ? "income" : "expense");
    setExpression(result.amount ? String(result.amount) : "");
    setCategory(result.category);
    setDate(result.date);
    setTime(result.time || "00:00");
    setNote("");
    setNoteOpen(false);
    setWalletId("");
    setWalletTouched(false);
    setSaving(false);
  }, [open, result, loadWallets]);

  useEffect(() => {
    if (open && result && !walletTouched && !walletId && cashWalletId) {
      setWalletId(cashWalletId);
    }
  }, [open, result, walletTouched, walletId, cashWalletId]);

  useEffect(() => {
    if (currentCategories.length && !currentCategories.some((item) => item.id === category)) {
      setCategory(currentCategories[0].id);
    }
  }, [currentCategories, category]);

  if (!open || !result) return null;

  function pressKey(key: string) {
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

  async function handleSave() {
    const currentResult = result;
    if (!currentResult) return;
    if (!date || !time) {
      toast.error("Vui lòng kiểm tra ngày và giờ");
      return;
    }
    if (total === null || !Number.isFinite(total)) {
      toast.error("Biểu thức số tiền chưa hợp lệ");
      return;
    }
    const amount = Math.round(total);
    if (amount <= 0 || !Number.isSafeInteger(amount)) {
      toast.error("Số tiền phải lớn hơn 0");
      return;
    }

    setSaving(true);
    try {
      const selectedWallet = wallets.find((wallet) => wallet.id === walletId);
      await onSave(
        {
          type,
          amount,
          category,
          date,
          time,
          note: note.trim() || undefined,
          method: getMethodForWallet(selectedWallet),
          walletId: walletId || undefined,
          source: "ocr",
          confidence: currentResult.confidence,
        },
        imageBase64 ?? ""
      );
      onClose();
    } catch (error) {
      console.error(error);
      toast.error("Có lỗi khi lưu giao dịch");
    } finally {
      setSaving(false);
    }
  }

  function fieldIcon(name: string) {
    return missing.has(name)
      ? <AlertTriangle size={12} className="text-amber-500" />
      : <Check size={12} className="text-emerald-600" />;
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Xác nhận giao dịch">
      <div className="flex h-full min-h-0 flex-col px-4 pb-1">
        <div>
          <label htmlFor="ocr-amount" className="mb-1 block text-[11px] font-bold tracking-[0.14em] text-[hsl(var(--muted-foreground))]">
            SỐ TIỀN {fieldIcon("amount")}
          </label>
          <div className="flex items-center rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/45 px-4 transition focus-within:border-[#8DB8F0] focus-within:bg-[#8DB8F0]/10">
            <input
              id="ocr-amount"
              type="text"
              inputMode="none"
              value={expression}
              onChange={(event) => setExpression(event.target.value.replace(/[^\d.+*/×÷−-]/g, ""))}
              className="min-w-0 flex-1 border-0 bg-transparent py-2 text-2xl font-bold tracking-tight text-[hsl(var(--foreground))] outline-none focus:ring-0"
              aria-label="Số tiền được nhận dạng"
            />
            <span className="text-xl font-semibold text-slate-500">đ</span>
          </div>
          <p className="mt-1 min-h-4 text-right text-xs text-[hsl(var(--muted-foreground))]">
            {total !== null && /[+−×÷]/.test(expression) ? `= ${new Intl.NumberFormat("vi-VN").format(Math.round(total))} đ` : " "}
          </p>
        </div>

        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain py-1">
        <p className="text-[11px] text-slate-500">
          Độ tin cậy: <span className={confidencePct >= 80 ? "font-semibold text-emerald-600" : confidencePct >= 60 ? "font-semibold text-amber-600" : "font-semibold text-rose-600"}>{confidencePct}%</span>
        </p>
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900">
          {(["expense", "income"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setType(value)}
              className={`soft-press min-h-10 rounded-xl text-sm font-semibold transition ${type === value ? value === "expense" ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow" : "bg-emerald-100 text-emerald-900 shadow ring-1 ring-emerald-200" : "text-slate-600 dark:text-slate-300"}`}
            >
              {value === "expense" ? "Chi tiêu" : "Thu nhập"}
            </button>
          ))}
        </div>

        <section>
          <h3 className="mb-2 text-[11px] font-bold tracking-[0.12em] text-slate-500">
            HẠNG MỤC {type === "expense" ? "CHI TIÊU" : "THU NHẬP"}
          </h3>
          <div className="grid grid-cols-4 gap-1">
            {currentCategories.map((item) => {
              const Icon = CATEGORY_ICONS[item.id] ?? Ellipsis;
              const active = category === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  aria-pressed={active}
                  className={`soft-press flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl border px-1 py-1.5 text-center transition ${active ? "border-[hsl(var(--primary))] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] ring-1 ring-[hsl(var(--ring))]/30" : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"}`}
                >
                  <Icon size={19} aria-hidden="true" />
                  <span className="line-clamp-2 text-[10px] font-medium leading-tight">
                    {item.id === "an_uong" ? "Ẩm thực / Ăn uống" : item.name}
                  </span>
                  {item.id === category && fieldIcon("category")}
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
          <label className="relative flex min-h-10 min-w-0 cursor-pointer items-center gap-2 overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]/65 px-3 text-sm transition focus-within:border-[#8DB8F0] focus-within:bg-[#8DB8F0]/10">
            <CalendarDays size={17} className="shrink-0 text-slate-500" />
            <span className="truncate">{date.split("-").reverse().join("/")} {fieldIcon("date")}</span>
            <input type="date" value={date} onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} onChange={(event) => setDate(event.target.value)} aria-label="Ngày giao dịch" className="absolute inset-0 box-border h-full w-full min-w-0 max-w-full cursor-pointer overflow-hidden opacity-0" />
          </label>
          <label className="flex min-h-10 min-w-0 items-center gap-2 overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]/65 px-3 text-sm transition focus-within:border-[#8DB8F0] focus-within:bg-[#8DB8F0]/10">
            <span className="text-xs font-semibold text-slate-500">GIỜ</span>
            <input type="time" value={time} onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} onChange={(event) => setTime(event.target.value)} aria-label="Giờ giao dịch" className="w-full min-w-0 flex-1 bg-transparent text-sm outline-none focus:ring-0" />
            {fieldIcon("time")}
          </label>
        </div>

        <label className="flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 dark:border-slate-700">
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
          <ChevronDown size={15} className="text-slate-500" />
        </label>

        {noteOpen ? (
          <label className="flex items-start gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700">
            <StickyNote size={17} className="mt-1 shrink-0 text-slate-500" />
            <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={2} placeholder="Thêm ghi chú..." onFocus={() => setKeypadOpen(false)} onBlur={() => setKeypadOpen(true)} className="min-w-0 flex-1 resize-none bg-transparent text-sm outline-none" />
          </label>
        ) : (
          <button type="button" onClick={() => setNoteOpen(true)} className="flex min-h-9 items-center gap-2 rounded-xl px-2 text-sm font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900">
            <StickyNote size={17} /> + Thêm ghi chú
          </button>
        )}

        </div>

        <div className="shrink-0 space-y-1 border-t border-[hsl(var(--border))] bg-[hsl(var(--card))] pt-2">
        <div className="grid grid-cols-4 gap-1">
          {keypadOpen && KEYPAD.map((key) => {
            const isOperator = ["÷", "×", "−", "+"].includes(key);
            const isDelete = key === "delete";
            return (
              <button key={key} type="button" onClick={() => pressKey(key)} aria-label={isDelete ? "Xóa ký tự cuối" : key} className={`soft-press flex min-h-11 items-center justify-center rounded-xl text-base font-semibold ${isOperator ? "bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]" : isDelete ? "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-200" : "bg-[hsl(var(--muted))] text-[hsl(var(--foreground))]"}`}>
                {isDelete ? "⌫" : key}
              </button>
            );
          })}
        </div>

        <button type="button" onClick={handleSave} disabled={saving} className="gradient-primary soft-press min-h-10 w-full rounded-2xl px-4 text-sm font-bold text-white shadow-lg shadow-blue-950/10 disabled:opacity-50">
          {saving ? <span className="flex items-center justify-center gap-2"><LoaderCircle size={18} className="animate-spin" /> Đang lưu...</span> : "Lưu giao dịch"}
        </button>
        </div>
      </div>
    </BottomSheet>
  );
}
