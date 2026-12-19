import { get, set, del, keys, clear } from "idb-keyval";
import { isTimeKey, type LoanRecord, type MonthlyBill, type Transaction, type Wallet } from "./types";
import * as walletStorage from "./wallets";

const TX_KEY = "transactions";
const IMG_PREFIX = "img_";
const WALLET_KEY = "wallets";
const BUDGET_KEY = "budgets";
const LOAN_KEY = "loans";
const MONTHLY_BILL_KEY = "monthly-bills";

// ================== GIAO DỊCH ==================
export async function getAllTransactions(): Promise<Transaction[]> {
  const data = await get<Transaction[]>(TX_KEY);
  // Older IndexedDB rows may not contain a time. Give them a stable, safe
  // display value while preserving the rest of each record unchanged.
  return (data ?? []).map((transaction) => ({
    ...transaction,
    time: isTimeKey(transaction.time) ? transaction.time : "00:00",
  }));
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
  // ✅ Sửa: Lấy dữ liệu từ IndexedDB thay vì localStorage
  const all = await getAllTransactions();
  
  // Nếu có ảnh, lưu ảnh vào kho ảnh (tùy chọn)
  if (imageBase64) {
    await saveImage(tx.id, imageBase64);
  }

  // Thêm giao dịch mới (kèm theo id ảnh nếu có)
  const newTx = imageBase64 ? { ...tx, imageId: tx.id } : tx;
  
  all.push(newTx);
  
  // ✅ Lưu lại toàn bộ vào IndexedDB
  await saveAllTransactions(all);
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

// ================== VÍ ==================
export async function saveAllWallets(wallets: Wallet[]): Promise<void> {
  await walletStorage.saveAllWallets(wallets);
}

export async function getAllWallets(): Promise<Wallet[]> {
  return walletStorage.getAllWallets();
}

// ================== NGÂN SÁCH ==================
export async function saveAllBudgets(budgets: any[]): Promise<void> {
  await set(BUDGET_KEY, budgets);
}

export async function getAllBudgets(): Promise<any[]> {
  const data = await get<any[]>(BUDGET_KEY);
  return data ?? [];
}

// ================== KHOẢN MƯỢN ==================
export async function getAllLoans(): Promise<LoanRecord[]> {
  return (await get<LoanRecord[]>(LOAN_KEY)) ?? [];
}

export async function saveAllLoans(loans: LoanRecord[]): Promise<void> {
  await set(LOAN_KEY, loans);
}

// ================== HÓA ĐƠN HÀNG THÁNG ==================
export async function getAllMonthlyBills(): Promise<MonthlyBill[]> {
  return (await get<MonthlyBill[]>(MONTHLY_BILL_KEY)) ?? [];
}

export async function saveAllMonthlyBills(bills: MonthlyBill[]): Promise<void> {
  await set(MONTHLY_BILL_KEY, bills);
}

// ================== ẢNH (OCR) ==================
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

// ================== XÓA DỮ LIỆU ==================
export async function clearAll(): Promise<void> {
  await clearAllTransactions();
  await del(WALLET_KEY);
  await del(BUDGET_KEY);
  await del(LOAN_KEY);
  await del(MONTHLY_BILL_KEY);
}

export async function clearAllTransactions(): Promise<void> {
  const all = await getAllTransactions();
  for (const tx of all) {
    if (tx.imageId) await del(IMG_PREFIX + tx.imageId);
  }
  await del(TX_KEY); // Chỉ xóa key giao dịch, giữ lại các key khác nếu cần
}
