// Quản lý ví/tài khoản

import { get, set } from "idb-keyval";
import type { Wallet, Transaction } from "./types";
import { nanoid } from "nanoid";

const WALLETS_KEY = "wallets";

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

export async function getAllWallets(): Promise<Wallet[]> {
  const data = await get<Wallet[]>(WALLETS_KEY);
  return data ?? [];
}

export async function saveAllWallets(wallets: Wallet[]): Promise<void> {
  await set(WALLETS_KEY, wallets);
}

export async function ensureDefaultWallets(): Promise<Wallet[]> {
  const existing = await getAllWallets();
  if (existing.length > 0) return existing;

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