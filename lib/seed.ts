// Tạo 12 giao dịch mẫu trong tháng hiện tại để demo

import type { Transaction } from "./types";
import * as db from "./db";
import { toDateKey } from "./format";

function dayOfMonth(day: number, month: number, year: number): string {
  const d = new Date(year, month, day);
  return toDateKey(d);
}

export async function seedDemoData(): Promise<void> {
  const existing = await db.getAllTransactions();
  if (existing.length > 0) return; // đã có dữ liệu, không seed

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-11

  const samples: Omit<Transaction, "id" | "createdAt">[] = [
    {
      type: "income",
      amount: 15000000,
      category: "luong",
      date: dayOfMonth(1, month, year),
      time: "09:00",
      note: "Lương tháng",
      method: "bank",
      bank: "VCB",
      source: "manual",
    },
    {
      type: "expense",
      amount: 50000,
      category: "an_uong",
      date: dayOfMonth(3, month, year),
      time: "12:30",
      note: "Cơm trưa văn phòng",
      method: "cash",
      source: "manual",
    },
    {
      type: "expense",
      amount: 120000,
      category: "an_uong",
      date: dayOfMonth(5, month, year),
      time: "19:15",
      note: "Highland Coffee",
      method: "ewallet",
      source: "ocr",
      confidence: 0.95,
    },
    {
      type: "expense",
      amount: 35000,
      category: "di_chuyen",
      date: dayOfMonth(7, month, year),
      time: "08:20",
      note: "Grab Bike đi làm",
      method: "ewallet",
      source: "ocr",
      confidence: 0.9,
    },
    {
      type: "expense",
      amount: 1250000,
      category: "mua_sam",
      date: dayOfMonth(10, month, year),
      time: "21:45",
      note: "Shopee - áo thun + quần",
      method: "bank",
      bank: "TCB",
      source: "ocr",
      confidence: 0.92,
    },
    {
      type: "expense",
      amount: 850000,
      category: "hoa_don",
      date: dayOfMonth(12, month, year),
      time: "10:00",
      note: "Tiền điện tháng này",
      method: "bank",
      bank: "MB",
      source: "manual",
    },
    {
      type: "expense",
      amount: 250000,
      category: "giai_tri",
      date: dayOfMonth(15, month, year),
      time: "20:00",
      note: "CGV - vé phim",
      method: "card",
      source: "manual",
    },
    {
      type: "expense",
      amount: 300000,
      category: "suc_khoe",
      date: dayOfMonth(18, month, year),
      time: "15:30",
      note: "Nhà thuốc Pharmacity",
      method: "cash",
      source: "manual",
    },
    {
      type: "income",
      amount: 2000000,
      category: "dau_tu",
      date: dayOfMonth(20, month, year),
      time: "14:00",
      note: "Cổ tức SSI",
      method: "bank",
      bank: "ACB",
      source: "manual",
    },
    {
      type: "expense",
      amount: 45000,
      category: "an_uong",
      date: dayOfMonth(22, month, year),
      time: "07:45",
      note: "Phở sáng",
      method: "cash",
      source: "manual",
    },
    {
      type: "expense",
      amount: 199000,
      category: "mua_sam",
      date: dayOfMonth(25, month, year),
      time: "22:10",
      note: "Shopee - tai nghe",
      method: "bank",
      bank: "TCB",
      source: "ocr",
      confidence: 0.88,
    },
    {
      type: "expense",
      amount: 75000,
      category: "an_uong",
      date: dayOfMonth(28, month, year),
      time: "18:00",
      note: "Trà sữa với bạn",
      method: "ewallet",
      source: "manual",
    },
  ];

  const { nanoid } = await import("nanoid");
  const txs: Transaction[] = samples.map((s) => ({
    ...s,
    id: nanoid(),
    createdAt: new Date().toISOString(),
  }));

  await db.saveAllTransactions(txs);
}