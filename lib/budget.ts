// Quản lý ngân sách tháng

import { get, set } from "idb-keyval";

export interface Budget {
  monthYear: string; // "YYYY-MM"
  limitAmount: number; // VNĐ
  createdAt: string;
}

const BUDGET_KEY = "budgets";

export async function getAllBudgets(): Promise<Budget[]> {
  const data = await get<Budget[]>(BUDGET_KEY);
  return data ?? [];
}

export async function saveAllBudgets(budgets: Budget[]): Promise<void> {
  await set(BUDGET_KEY, budgets);
}

export async function getBudget(monthYear: string): Promise<Budget | null> {
  const all = await getAllBudgets();
  return all.find((b) => b.monthYear === monthYear) ?? null;
}

export async function setBudget(
  monthYear: string,
  limitAmount: number
): Promise<Budget> {
  const all = await getAllBudgets();
  const idx = all.findIndex((b) => b.monthYear === monthYear);
  const budget: Budget = {
    monthYear,
    limitAmount,
    createdAt: new Date().toISOString(),
  };
  if (idx >= 0) {
    all[idx] = budget;
  } else {
    all.push(budget);
  }
  await saveAllBudgets(all);
  return budget;
}

export async function deleteBudget(monthYear: string): Promise<void> {
  const all = await getAllBudgets();
  await saveAllBudgets(all.filter((b) => b.monthYear !== monthYear));
}

// ---------- Tính toán ----------

export interface BudgetStatus {
  /** Ngân sách tháng */
  limit: number;
  /** Đã chi trong tháng */
  spent: number;
  /** Còn lại = limit - spent (có thể âm) */
  remaining: number;
  /** % đã chi (0-100+) */
  percentUsed: number;
  /** Số ngày còn lại trong tháng (bao gồm hôm nay) */
  daysLeft: number;
  /** Hạn mức được tiêu mỗi ngày còn lại */
  dailyLimit: number;
  /** Đã chi hôm nay */
  spentToday: number;
  /** Còn được tiêu hôm nay = dailyLimit - spentToday (có thể âm) */
  dailyRemaining: number;
  /** Trạng thái */
  status: "safe" | "warning" | "danger" | "over";
}

/**
 * Tính trạng thái ngân sách cho tháng hiện tại
 * @param limitAmount Ngân sách tháng
 * @param monthlyExpense Tổng chi trong tháng
 * @param todayExpense Tổng chi hôm nay
 * @param currentDate Ngày hiện tại (mặc định new Date())
 */
export function calcBudgetStatus(
  limitAmount: number,
  monthlyExpense: number,
  todayExpense: number,
  currentDate: Date = new Date()
): BudgetStatus {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const today = currentDate.getDate();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysLeft = daysInMonth - today + 1; // bao gồm hôm nay

  const remaining = limitAmount - monthlyExpense;
  const percentUsed = limitAmount > 0 ? (monthlyExpense / limitAmount) * 100 : 0;
  const dailyLimit = daysLeft > 0 ? Math.max(0, remaining / daysLeft) : 0;
  const dailyRemaining = dailyLimit - todayExpense;

  let status: BudgetStatus["status"] = "safe";
  if (remaining < 0) status = "over";
  else if (percentUsed >= 90) status = "danger";
  else if (percentUsed >= 70) status = "warning";

  return {
    limit: limitAmount,
    spent: monthlyExpense,
    remaining,
    percentUsed,
    daysLeft,
    dailyLimit,
    spentToday: todayExpense,
    dailyRemaining,
    status,
  };
}