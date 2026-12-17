// Quản lý ví/tài khoản

import { get, set } from "idb-keyval";
import type { Wallet, Transaction } from "./types";
import { nanoid } from "nanoid";

const WALLETS_KEY = "wallets";
const LEGACY_STORAGE_KEYS = ["wallets", "wallets-store", "wallet-store"];

export const DEFAULT_WALLETS: Omit<Wallet, "id" | "createdAt">[] = [
  {
    name: "Tiền mặt",
    type: "cash",
    icon: "💵",
    color: "#22c55e",
    initialBalance: 0,
  },
  {
    name: "Momo",
    type: "ewallet",
    icon: "📱",
    color: "#ec4899",
    initialBalance: 0,
  },
  {
    name: "Vietcombank",
    type: "bank",
    icon: "🏦",
    color: "#22c55e",
    initialBalance: 0,
  },
];

interface WalletReadResult {
  found: boolean;
  valid: boolean;
  wallets: Wallet[];
}

function normalizeWallet(value: unknown): Wallet | null {
  if (!value || typeof value !== "object") return null;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== "string" || !item.id.trim() || typeof item.name !== "string" || !item.name.trim()) return null;

  const types: Wallet["type"][] = ["cash", "ewallet", "bank", "credit"];
  const inferredType: Wallet["type"] = /cash|tiền mặt/i.test(item.name)
    ? "cash"
    : /momo|ewallet|ví điện tử/i.test(item.name)
    ? "ewallet"
    : /thẻ|credit/i.test(item.name)
    ? "credit"
    : "bank";
  const type = types.includes(item.type as Wallet["type"])
    ? (item.type as Wallet["type"])
    : inferredType;
  const defaultIcons: Record<Wallet["type"], string> = {
    cash: "💵",
    ewallet: "📱",
    bank: "🏦",
    credit: "💳",
  };
  const defaultColors: Record<Wallet["type"], string> = {
    cash: "#22c55e",
    ewallet: "#ec4899",
    bank: "#2563eb",
    credit: "#f59e0b",
  };

  return {
    id: item.id,
    name: item.name,
    type,
    icon: typeof item.icon === "string" ? item.icon : defaultIcons[type],
    color: typeof item.color === "string" ? item.color : defaultColors[type],
    initialBalance: typeof item.initialBalance === "number" && Number.isFinite(item.initialBalance)
      ? item.initialBalance
      : 0,
    createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date(0).toISOString(),
  };
}

function parseWalletPayload(value: unknown): WalletReadResult {
  let payload = value;
  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload);
    } catch {
      return { found: true, valid: false, wallets: [] };
    }
  }

  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    const record = payload as Record<string, unknown>;
    const state = record.state && typeof record.state === "object"
      ? record.state as Record<string, unknown>
      : undefined;
    payload = Array.isArray(record.wallets) ? record.wallets : state?.wallets;
  }

  if (!Array.isArray(payload)) return { found: true, valid: false, wallets: [] };
  const wallets = payload.map(normalizeWallet).filter((wallet): wallet is Wallet => wallet !== null);
  return { found: true, valid: wallets.length === payload.length, wallets };
}

async function readIndexedWallets(): Promise<WalletReadResult> {
  try {
    const stored = await get<unknown>(WALLETS_KEY);
    if (stored === undefined) return { found: false, valid: true, wallets: [] };
    return parseWalletPayload(stored);
  } catch {
    // Treat an unreadable key as existing data: callers must not replace it with defaults.
    return { found: true, valid: false, wallets: [] };
  }
}

function readLegacyWallets(): WalletReadResult {
  if (typeof window === "undefined") return { found: false, valid: true, wallets: [] };
  for (const key of LEGACY_STORAGE_KEYS) {
    try {
      const stored = window.localStorage.getItem(key);
      if (stored !== null) return parseWalletPayload(stored);
    } catch {
      return { found: true, valid: false, wallets: [] };
    }
  }
  return { found: false, valid: true, wallets: [] };
}

export async function getAllWallets(): Promise<Wallet[]> {
  const indexed = await readIndexedWallets();
  if (indexed.valid && indexed.wallets.length > 0) return indexed.wallets;

  const legacy = readLegacyWallets();
  if (legacy.valid && legacy.found && legacy.wallets.length > 0) return legacy.wallets;
  return indexed.wallets;
}

export async function saveAllWallets(wallets: Wallet[]): Promise<void> {
  const current = await readIndexedWallets();
  if (current.found && !current.valid) {
    throw new Error("Dữ liệu ví hiện có không đọc được; không ghi đè để bảo toàn dữ liệu.");
  }
  await set(WALLETS_KEY, wallets);
}

export async function ensureDefaultWallets(): Promise<Wallet[]> {
  const indexed = await readIndexedWallets();
  if (indexed.found) {
    if (indexed.valid && indexed.wallets.length > 0) return indexed.wallets;
    const legacy = readLegacyWallets();
    if (legacy.found && legacy.valid && legacy.wallets.length > 0) return legacy.wallets;
    if (indexed.valid) return indexed.wallets;
    throw new Error("Dữ liệu ví hiện có không đọc được; giữ nguyên dữ liệu để khôi phục sau.");
  }

  const legacy = readLegacyWallets();
  if (legacy.found) {
    if (legacy.valid) return legacy.wallets;
    throw new Error("Dữ liệu ví cũ trong bộ nhớ trình duyệt không đọc được.");
  }

  const wallets: Wallet[] = DEFAULT_WALLETS.map((w) => ({
    ...w,
    id: nanoid(),
    createdAt: new Date().toISOString(),
  }));
  await saveAllWallets(wallets);
  return wallets;
}

export async function addWallet(
  input: Omit<Wallet, "id" | "createdAt">
): Promise<Wallet> {
  const wallet: Wallet = {
    ...input,
    id: nanoid(),
    createdAt: new Date().toISOString(),
  };
  const all = await getAllWallets();
  all.push(wallet);
  await saveAllWallets(all);
  return wallet;
}

export async function updateWallet(wallet: Wallet): Promise<void> {
  const all = await getAllWallets();
  const idx = all.findIndex((w) => w.id === wallet.id);
  if (idx >= 0) {
    all[idx] = wallet;
    await saveAllWallets(all);
  }
}

export async function deleteWallet(id: string): Promise<void> {
  const all = await getAllWallets();
  await saveAllWallets(all.filter((w) => w.id !== id));
}

/**
 * Tính số dư hiện tại của ví = initialBalance + thu - chi
 */
export function calcWalletBalance(
  wallet: Wallet,
  transactions: Transaction[]
): number {
  let balance = wallet.initialBalance;
  for (const t of transactions) {
    if (t.walletId !== wallet.id) continue;
    if (t.type === "income") balance += t.amount;
    else if (t.type === "expense") balance -= t.amount;
  }
  return balance;
}
