"use client";

import { useState } from "react";
import { Wallet, CreditCard, Landmark, Smartphone, Eye, EyeOff } from "lucide-react";
import { clsx } from "clsx";
import type { Transaction, Wallet as WalletType } from "@/lib/types";
import { calcWalletBalance } from "@/lib/wallets";
import { formatVND } from "@/lib/format";

interface WalletCardProps {
  wallet: WalletType;
  transactions: Transaction[];
  active?: boolean;
  onSelect?: () => void;
  balanceVisible?: boolean;
  onToggleBalance?: () => void;
  compact?: boolean;
  hideBalance?: boolean;
}

export function WalletCard({ wallet, transactions, active = false, onSelect, balanceVisible, onToggleBalance, compact = false, hideBalance = false }: WalletCardProps) {
  const [localBalanceVisible, setLocalBalanceVisible] = useState(true);
  const isBalanceVisible = balanceVisible ?? localBalanceVisible;
  const balance = calcWalletBalance(wallet, transactions);
  const Icon = wallet.type === "bank"
    ? Landmark
    : wallet.type === "credit"
      ? CreditCard
      : wallet.type === "ewallet"
        ? Smartphone
        : Wallet;

  if (compact) {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={active}
        className={clsx(
          "flex min-h-[60px] w-full min-w-0 items-center gap-2 rounded-2xl border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8DB8F0]",
          active
            ? "border-[#8DB8F0] bg-[#8DB8F0]/20 shadow-sm"
            : "border-slate-200/80 bg-white/90 hover:border-[#8DB8F0]/70 hover:bg-[#F0F5FA] dark:border-[hsl(var(--border))] dark:bg-[hsl(var(--card))]"
        )}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#8DB8F0]/20 text-[#365B88] dark:text-[#B9D3F4]">
          <Icon size={17} aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-xs font-bold text-[#243B53] dark:text-[hsl(var(--foreground))]">{wallet.name}</span>
          <span className="truncate text-[11px] font-semibold text-[#365B88] dark:text-[#B9D3F4]">
            {hideBalance ? "••••" : formatVND(balance)}
          </span>
        </span>
      </button>
    );
  }

  const cardClass = clsx(
    "group relative flex min-h-[112px] w-full flex-col overflow-hidden rounded-[20px] border p-3 text-left shadow-[0_12px_28px_-22px_rgba(36,59,83,0.55)] transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8DB8F0]",
    active
      ? "border-[#8DB8F0] bg-gradient-to-br from-[#8DB8F0]/45 via-[#F0F5FA] to-white shadow-[0_16px_34px_-20px_rgba(54,91,136,0.48)] dark:via-[hsl(var(--card))] dark:to-[hsl(var(--card))]"
      : "border-[hsl(var(--border))]/80 bg-white/90 hover:-translate-y-0.5 hover:border-[#8DB8F0]/70 hover:shadow-[0_16px_32px_-22px_rgba(54,91,136,0.42)] dark:bg-[hsl(var(--card))] dark:hover:bg-[hsl(var(--muted))]"
  );

  const content = (
    <>
      <div className="relative flex min-w-0 items-center gap-1.5 pr-9">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#8DB8F0]/25 text-[#365B88] dark:text-[#B9D3F4]">
          <Icon size={19} strokeWidth={2} aria-hidden="true" />
        </span>
        <p className="min-w-0 truncate text-sm font-bold tracking-tight text-[#243B53] dark:text-[hsl(var(--foreground))]">{wallet.name}</p>
      </div>

      <div className="relative mt-auto min-w-0 pt-2">
        <div className="flex min-w-0 items-end justify-between gap-2">
          <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">Số dư</span>
          <span className={clsx(
            "truncate text-right text-sm font-extrabold tracking-tight",
            balance < 0 ? "text-rose-600 dark:text-rose-300" : "text-[#365B88] dark:text-[#B9D3F4]"
          )}>
            {isBalanceVisible ? formatVND(balance) : "•••••"}
          </span>
        </div>
      </div>
    </>
  );

  return (
    <div className="relative">
      {onSelect
        ? <button type="button" onClick={onSelect} aria-pressed={active} className={cardClass}>{content}</button>
        : <div className={cardClass}>{content}</div>}
      <button
        type="button"
        onClick={onToggleBalance ?? (() => setLocalBalanceVisible((visible) => !visible))}
        aria-label={`${isBalanceVisible ? "Ẩn" : "Hiện"} tất cả số dư`}
        aria-pressed={!isBalanceVisible}
        className="absolute right-1.5 top-1.5 z-10 flex h-11 w-11 items-center justify-center rounded-xl text-[#365B88] transition-colors hover:bg-[#F0F5FA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8DB8F0] dark:text-[#B9D3F4]"
      >
        {isBalanceVisible ? <Eye size={18} aria-hidden="true" /> : <EyeOff size={18} aria-hidden="true" />}
      </button>
    </div>
  );
}
