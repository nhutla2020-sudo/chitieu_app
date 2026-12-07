import { Wallet, CreditCard, Landmark, Smartphone } from "lucide-react";
import { clsx } from "clsx";
import type { Transaction, Wallet as WalletType } from "@/lib/types";
import { calcWalletBalance } from "@/lib/wallets";
import { formatVND } from "@/lib/format";

interface WalletCardProps {
  wallet: WalletType;
  transactions: Transaction[];
}

export function WalletCard({ wallet, transactions }: WalletCardProps) {
  const balance = calcWalletBalance(wallet, transactions);

  // Lấy icon dựa theo tên ví (bạn có thể tùy chỉnh)
  const getIcon = () => {
    if (wallet.name.toLowerCase().includes("momo")) return <Smartphone size={18} />;
    if (wallet.name.toLowerCase().includes("bank") || wallet.name.toLowerCase().includes("vcb")) return <Landmark size={18} />;
    return <Wallet size={18} />;
  };

  return (
    <div className="flex items-center gap-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3 transition-colors hover:bg-[hsl(var(--muted))]">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]">
        {getIcon()}
      </div>
      <div className="flex min-w-0 flex-col">
        {/* ✅ Sửa màu chữ tên ví: text-[hsl(var(--foreground))] sẽ tự đổi đen/trắng theo theme */}
        <span className="truncate text-sm font-semibold text-[hsl(var(--foreground))]">
          {wallet.name}
        </span>
        {/* ✅ Sửa màu chữ số tiền: Thêm dark:text-green-400 để sáng ở dark mode */}
        <span className={clsx(
          "text-xs font-bold",
          balance < 0 ? "text-red-500 dark:text-red-400" : "text-green-600 dark:text-green-400"
        )}>
          {formatVND(balance)}
        </span>
      </div>
    </div>
  );
}