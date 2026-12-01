"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Wallet } from "@/lib/types";

interface Props {
  open: boolean;
  initial?: Wallet | null;
  onClose: () => void;
  onSave: (data: Omit<Wallet, "id" | "createdAt">) => Promise<void>;
}

const TYPES: { value: Wallet["type"]; label: string; icon: string; color: string }[] = [
  { value: "cash", label: "Tiền mặt", icon: "💵", color: "#22c55e" },
  { value: "ewallet", label: "Ví điện tử", icon: "📱", color: "#ec4899" },
  { value: "bank", label: "Ngân hàng", icon: "🏦", color: "#2563eb" },
  { value: "credit", label: "Thẻ tín dụng", icon: "💳", color: "#f59e0b" },
];

const COLOR_OPTIONS = [
  "#2563eb",
  "#22c55e",
  "#ef4444",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
  "#f97316",
  "#64748b",
];

const ICON_OPTIONS = ["💵", "📱", "🏦", "💳", "💰", "🪙", "💎", "🎯", "🏧", "💸"];

export function WalletForm({ open, initial, onClose, onSave }: Props) {
  const [name, setName] = useState("");
  const [type, setType] = useState<Wallet["type"]>("bank");
  const [icon, setIcon] = useState("🏦");
  const [color, setColor] = useState("#2563eb");
  const [initialBalance, setInitialBalance] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setName(initial.name);
      setType(initial.type);
      setIcon(initial.icon);
      setColor(initial.color);
      setInitialBalance(
        initial.initialBalance
          ? new Intl.NumberFormat("vi-VN").format(initial.initialBalance)
          : ""
      );
    } else {
      setName("");
      setType("bank");
      setIcon("🏦");
      setColor("#2563eb");
      setInitialBalance("");
    }
    setError("");
  }, [open, initial]);

  if (!open) return null;

  function handleTypeChange(newType: Wallet["type"]) {
    setType(newType);
    const preset = TYPES.find((t) => t.value === newType);
    if (preset) {
      setIcon(preset.icon);
      setColor(preset.color);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Vui lòng nhập tên ví");
      return;
    }

    const balanceNum = initialBalance
      ? parseInt(initialBalance.replace(/[.,\s]/g, ""), 10)
      : 0;

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        type,
        icon,
        color,
        initialBalance: isNaN(balanceNum) ? 0 : balanceNum,
      });
      onClose();
    } catch (err) {
      console.error(err);
      setError("Có lỗi khi lưu");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-md border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-3 py-2 text-sm text-[hsl(var(--foreground))] placeholder:text-[hsl(var(--muted-foreground))] focus:border-[hsl(var(--primary))] focus:outline-none";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-[hsl(var(--card))] p-4 text-[hsl(var(--foreground))] shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {initial ? "Sửa ví" : "Thêm ví mới"}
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
          {/* Preview */}
          <div className="flex items-center gap-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/40 p-3">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl"
              style={{ backgroundColor: color + "25", color }}
            >
              {icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {name || "Tên ví"}
              </p>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                {TYPES.find((t) => t.value === type)?.label}
              </p>
            </div>
          </div>

          {/* Tên */}
          <div>
            <label className="mb-1 block text-xs font-medium text-[hsl(var(--muted-foreground))]">
              Tên ví
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Vietcombank, Momo, Tiền mặt..."
              className={inputClass}
              required
            />
          </div>

          {/* Loại */}
          <div>
            <label className="mb-1 block text-xs font-medium text-[hsl(var(--muted-foreground))]">
              Loại ví
            </label>
            <div className="grid grid-cols-2 gap-1">
              {TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => handleTypeChange(t.value)}
                  className={[
                    "flex items-center gap-1.5 rounded-md border px-2 py-1.5 text-xs font-medium transition",
                    type === t.value
                      ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10 text-[hsl(var(--primary))]"
                      : "border-[hsl(var(--border))] bg-[hsl(var(--background))] text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]",
                  ].join(" ")}
                >
                  <span>{t.icon}</span> {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Icon */}
          <div>
            <label className="mb-1 block text-xs font-medium text-[hsl(var(--muted-foreground))]">
              Icon
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ICON_OPTIONS.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIcon(i)}
                  className={[
                    "flex h-10 w-10 items-center justify-center rounded-md border text-lg transition",
                    icon === i
                      ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/10"
                      : "border-[hsl(var(--border))] bg-[hsl(var(--background))] hover:bg-[hsl(var(--muted))]",
                  ].join(" ")}
                >
                  {i}
                </button>
              ))}
            </div>
          </div>

          {/* Màu */}
          <div>
            <label className="mb-1 block text-xs font-medium text-[hsl(var(--muted-foreground))]">
              Màu
            </label>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={[
                    "h-8 w-8 rounded-full border-2 transition",
                    color === c
                      ? "border-[hsl(var(--foreground))] scale-110"
                      : "border-transparent hover:scale-105",
                  ].join(" ")}
                  style={{ backgroundColor: c }}
                  aria-label={`Màu ${c}`}
                />
              ))}
            </div>
          </div>

          {/* Số dư ban đầu */}
          <div>
            <label className="mb-1 block text-xs font-medium text-[hsl(var(--muted-foreground))]">
              Số dư ban đầu (tùy chọn)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={initialBalance}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^\d]/g, "");
                setInitialBalance(
                  raw
                    ? new Intl.NumberFormat("vi-VN").format(parseInt(raw, 10))
                    : ""
                );
              }}
              placeholder="0"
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
  );
}