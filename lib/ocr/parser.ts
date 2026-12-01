// Parser trích xuất thông tin giao dịch từ text OCR tin nhắn ngân hàng
// Trả về ParseResult đầy đủ để điền vào form

import { detectBank } from "./banks";
import { guessCategory, normalize } from "./categoryMapper";

export interface ParseResult {
  amount: number;
  type: "expense" | "income" | "transfer";
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  bank: string | null;
  note: string;
  category: string;
  confidence: number; // 0-1
  missingFields: string[];
}

/** Lấy hôm nay dạng YYYY-MM-DD */
function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Lấy giờ hiện tại dạng HH:mm */
function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(
    d.getMinutes()
  ).padStart(2, "0")}`;
}

/**
 * Trích xuất số tiền từ text.
 * Hỗ trợ: 500,000 / 500.000 / 500000 / +2,500,000 / -1.200.000
 */
function extractAmount(text: string): number | null {
  // Ưu tiên số có dấu +/- (tin nhắn NH)
  const signed = text.match(/[+\-]\s?(\d{1,3}(?:[.,]\d{3})+|\d+)\s?(?:VND|VNĐ|đ|d)/i);
  if (signed) {
    const raw = signed[1].replace(/[.,]/g, "");
    const n = parseInt(raw, 10);
    if (!isNaN(n) && n > 0) return n;
  }

  // Hóa đơn: "Tổng cộng: 125.000", "Total: 125,000", "Thành tiền: 125000"
  const labeled = text.match(
    /(?:tổng\s*(?:tiền|cộng)?|total|thành tiền|thanh toán)[:\s]*([\d.,]{3,15})/i
  );
  if (labeled) {
    const raw = labeled[1].replace(/[.,]/g, "");
    const n = parseInt(raw, 10);
    if (!isNaN(n) && n > 0) return n;
  }

  // Fallback: số tiền có dấu chấm/phẩy ngăn cách (VD 500.000)
  const anyAmount = text.match(/(\d{1,3}(?:[.,]\d{3})+)\s*(?:vnd|vnđ|đ|d)?/i);
  if (anyAmount) {
    const raw = anyAmount[1].replace(/[.,]/g, "");
    const n = parseInt(raw, 10);
    if (!isNaN(n) && n > 0) return n;
  }

  // Fallback cuối: số đứng sau "GD:", "TK:"
  const labeled2 = text.match(/(?:so tien|số tiền|gd|giao dịch|tk)[:\s]+([+\-]?\s?\d{1,3}(?:[.,]\d{3})+)/i);
  if (labeled2) {
    const raw = labeled2[1].replace(/[+\-\s.,]/g, "");
    const n = parseInt(raw, 10);
    if (!isNaN(n) && n > 0) return n;
  }

  return null;
}

function extractType(text: string): "expense" | "income" | "transfer" {
  const n = normalize(text);
  if (
    /(ghi co|nhan tien|nhan chuyen|credit|cong tien|\+\s?\d)/i.test(n) ||
    /\+/.test(text)
  ) {
    return "income";
  }
  if (
    /(ghi no|tru tien|thanh toan|chuyen di|debit|-\s?\d)/i.test(n) ||
    /-/.test(text)
  ) {
    return "expense";
  }
  // Hóa đơn mặc định là chi tiêu
  return "expense";
}

/** Trích xuất ngày dạng YYYY-MM-DD */
function extractDate(text: string): string | null {
  // dd/mm/yy hoặc dd/mm/yyyy hoặc dd-mm-yyyy
  const m = text.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (!m) return null;
  let [, dd, mm, yy] = m;
  let year = parseInt(yy, 10);
  if (year < 100) year += 2000; // 26 → 2026
  const d = String(parseInt(dd, 10)).padStart(2, "0");
  const mo = String(parseInt(mm, 10)).padStart(2, "0");
  return `${year}-${mo}-${d}`;
}

/** Trích xuất giờ dạng HH:mm */
function extractTime(text: string): string | null {
  // HH:mm, ưu tiên sau chữ "luc"
  const m = text.match(/(?:luc\s+)?(\d{1,2}):(\d{2})/i);
  if (!m) return null;
  const h = String(parseInt(m[1], 10)).padStart(2, "0");
  const min = m[2];
  return `${h}:${min}`;
}

/**
 * Trích xuất ghi chú giao dịch.
 * Tìm sau các marker: "ND:", "Nội dung:", "ND giao dịch:", "Noi dung:"
 */
function extractNote(text: string): string {
  // Tin nhắn NH
  const m = text.match(
    /(?:ND|Nội dung|Noi dung|ND giao dich|ND giao dịch)\s*[:\-]\s*(.+?)(?:\.|$)/i
  );
  if (m) return m[1].trim().slice(0, 100);

  // Hóa đơn: lấy dòng đầu tiên (thường là tên cửa hàng)
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length > 2);
  if (lines.length > 0) {
    // Bỏ dòng chỉ có số, ký tự đặc biệt
    const firstLine = lines.find(
      (l) => /[a-zA-ZÀ-ỹ]/.test(l) && l.length < 80
    );
    if (firstLine) return firstLine.slice(0, 100);
  }

  return "";
}

/**
 * Parse toàn bộ text tin nhắn ngân hàng thành ParseResult.
 */
export function parseTransaction(text: string): ParseResult {
  const missingFields: string[] = [];

  const amount = extractAmount(text);
  if (amount === null) missingFields.push("amount");

  const type = extractType(text);
  const date = extractDate(text);
  if (!date) missingFields.push("date");

  const time = extractTime(text);
  if (!time) missingFields.push("time");

  const bank = detectBank(text);
  if (!bank) missingFields.push("bank");

  const note = extractNote(text);
  const category = guessCategory(note);

  // Tính confidence dựa trên số trường thiếu
  let confidence: number;
  if (missingFields.length === 0) confidence = 0.95;
  else if (missingFields.length === 1) confidence = 0.75;
  else if (missingFields.length === 2) confidence = 0.55;
  else confidence = 0.35;

  return {
    amount: amount ?? 0,
    type,
    date: date ?? todayISO(),
    time: time ?? nowTime(),
    bank,
    note,
    category,
    confidence,
    missingFields,
  };
}