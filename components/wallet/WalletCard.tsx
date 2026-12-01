"use client";

import type { Wallet, Transaction } from "@/lib/types";
import { calcWalletBalance } from "@/lib/wallets";
import { formatVND } from "@/lib/format";
import { Wallet as WalletIcon, Smartphone, Landmark, CreditCard } from "lucide-react";

interface Props {
  wallet: Wallet;
  transactions: Transaction[];
  onClick?: () => void;
}

function WalletTypeIcon({ type }: { type: Wallet["type"] }) {
  if (type === "cash") return <WalletIcon size={18} />;
  if (type === "ewallet") return <Smartphone size={18} />;
  if (type === "credit") return <CreditCard size={18} />;
  return <Landmark size={18} />;
}

export function WalletCard({ wallet, transactions, onClick }: Props) {
  const balance = calcWalletBalance(wallet, transactions);

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-2.5 text-left transition hover:border-[hsl(var(--primary))]"
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: wallet.color + "20", color: wallet.color }}
      >
        <WalletTypeIcon type={wallet.type} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{wallet.name}</p>
        <p
          className={[
            "text-xs font-semibold",
            balance >= 0 ? "text-green-600" : "text-red-600",
          ].join(" ")}
        >
          {formatVND(balance)}
        </p>
      </div>
    </button>
  );
}