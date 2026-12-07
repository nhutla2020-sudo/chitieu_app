import { get, set, del, keys, clear } from "idb-keyval";
import type { Transaction } from "./types";

const TX_KEY = "transactions";
const IMG_PREFIX = "img_";

// ✅ Thêm hàm lưu Ví
const WALLET_KEY = "wallets";
export async function saveAllWallets(wallets: any[]): Promise<void> {
  await set(WALLET_KEY, wallets);
}

export async function getAllWallets(): Promise<any[]> {
  const data = await get<any[]>(WALLET_KEY);
  return data ?? [];
}

// ✅ Thêm hàm lưu Ngân sách
const BUDGET_KEY = "budgets";
export async function saveAllBudgets(budgets: any[]): Promise<void> {
  await set(BUDGET_KEY, budgets);
}

export async function getAllBudgets(): Promise<any[]> {
  const data = await get<any[]>(BUDGET_KEY);
  return data ?? [];
}
export async function getAllTransactions(): Promise<Transaction[]> {
  const data = await get<Transaction[]>(TX_KEY);
  return data ?? [];
}

export async function saveAllTransactions(txs: Transaction[]): Promise<void> {
  await set(TX_KEY, txs);
}

export async function getTransactionsByDate(date: string): Promise<Transaction[]> {
  const all = await getAllTransactions();
  return all.filter((t) => t.date === date);
}

export async function addTransaction(
  tx: Transaction,
  imageBase64?: string
): Promise<void> {
  const all = JSON.parse(localStorage.getItem("transactions") || "[]");
  all.push(imageBase64 ? { ...tx, imageBase64 } : tx);
  localStorage.setItem("transactions", JSON.stringify(all));
}

export async function updateTransaction(tx: Transaction): Promise<void> {
  const all = await getAllTransactions();
  const idx = all.findIndex((t) => t.id === tx.id);
  if (idx >= 0) {
    all[idx] = tx;
    await saveAllTransactions(all);
  }
}

export async function deleteTransaction(id: string): Promise<void> {
  const all = await getAllTransactions();
  const tx = all.find((t) => t.id === id);
  if (tx?.imageId) {
    await del(IMG_PREFIX + tx.imageId);
  }
  await saveAllTransactions(all.filter((t) => t.id !== id));
}

export async function clearAllTransactions(): Promise<void> {
  const all = await getAllTransactions();
  for (const tx of all) {
    if (tx.imageId) await del(IMG_PREFIX + tx.imageId);
  }
  await clear();
}

export async function saveImage(id: string, base64: string): Promise<void> {
  await set(IMG_PREFIX + id, base64);
}

export async function getImage(id: string): Promise<string | null> {
  const data = await get<string>(IMG_PREFIX + id);
  return data ?? null;
}

export async function estimateUsage(): Promise<number> {
  const allKeys = await keys();
  return allKeys.filter((k) => String(k).startsWith(IMG_PREFIX)).length;
}
// ✅ HÀM NÀY ĐANG BỊ THIẾU - THÊM VÀO ĐÂY
export async function clearAll(): Promise<void> {
  await del(TX_KEY);
}