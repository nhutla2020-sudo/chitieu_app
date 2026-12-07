// Bộ lọc thông minh: phân biệt tin nhắn ngân hàng, hóa đơn, và ảnh linh tinh
// 3 loại:
//   - "bank": tin nhắn biến động số dư ngân hàng
//   - "receipt": hóa đơn, biên lai, bill
//   - null: không phải giao dịch

import { detectBank } from "./banks";
import { normalize } from "./categoryMapper";

export type TransactionKind = "bank" | "receipt" | null;

const TRANSACTION_KEYWORDS = [
  "biến động số dư", "giao dịch", "gd:", "tk:", "tài khoản",
  "số dư", "ghi có", "ghi nợ", "chuyển khoản", "thanh toán",
  "nhận tiền", "trừ tiền", "cộng tiền", "credit", "debit",
];

const RECEIPT_KEYWORDS = [
  "hóa đơn", "hoá đơn", "bill", "receipt", "invoice",
  "tổng tiền", "tổng cộng", "thanh toán", "total",
  "cảm ơn quý khách", "cảm ơn bạn", "thank you",
  "mã đơn", "mã hóa đơn", "order", "invoice no",
  "ngày", "giờ", "thu ngân", "cashier", "quầy",
  "siêu thị", "cửa hàng", "nhà hàng", "quán",
  "vinmart", "winmart", "coopmart", "bigc", "go!",
  "highlands", "starbucks", "phúc long", "trung nguyên",
  "kfc", "lotteria", "mcdonald", "jollibee", "pizza",
  "grab", "shopee", "lazada", "tiki",
];

/**
 * Phân loại text: tin nhắn NH, hóa đơn, hay linh tinh
 */
export function classifyTransaction(text: string): TransactionKind {
  if (!text || text.trim().length < 10) return null;
  const n = normalize(text);

  // Ưu tiên 1: tin nhắn ngân hàng
  const hasBank = detectBank(text) !== null;
  const hasAmount = /[+\-]\s?[\d.,]{3,15}\s?(vnd|vnđ|đ|d)/i.test(text) ||
    /(số tiền|giao dịch|gd|tổng|total)[:\s]+[\d.,]{3,15}/i.test(text);
  const hasTxKeyword = TRANSACTION_KEYWORDS.some((k) => n.includes(normalize(k)));

  if (hasBank && hasAmount && hasTxKeyword) {
    return "bank";
  }

  // Ưu tiên 2: hóa đơn
  // Phải có số tiền + ít nhất 2 từ khóa hóa đơn
  const receiptKeywordCount = RECEIPT_KEYWORDS.filter((k) =>
    n.includes(normalize(k))
  ).length;
  if (hasAmount && receiptKeywordCount >= 2) {
    return "receipt";
  }

  return null;
}

/**
 * Giữ tương thích với code cũ — trả về true nếu là bất kỳ giao dịch nào
 */
export function isBankTransaction(text: string): boolean {
  return classifyTransaction(text) !== null;
}

/**
 * Debug: giải thích tại sao pass/fail
 */
export function explainFilter(text: string): {
  pass: boolean;
  kind: TransactionKind;
  reasons: string[];
  failedAt: string | null;
} {
  const kind = classifyTransaction(text);
  const n = normalize(text);
  const reasons: string[] = [];

  if (kind === "bank") {
    reasons.push("✓ Có tên NH + số tiền + từ khóa giao dịch");
    return { pass: true, kind, reasons, failedAt: null };
  }
  if (kind === "receipt") {
    reasons.push("✓ Có số tiền + từ khóa hóa đơn");
    return { pass: true, kind, reasons, failedAt: null };
  }

  if (!text || text.trim().length < 10) {
    reasons.push("✗ Text quá ngắn");
    return { pass: false, kind: null, reasons, failedAt: "length" };
  }

  const hasBank = detectBank(text) !== null;
  if (!hasBank) reasons.push("✗ Không có tên ngân hàng");

  const hasAmount = /[\d.,]{3,15}/.test(text);
  if (!hasAmount) reasons.push("✗ Không có số tiền");

  const receiptCount = RECEIPT_KEYWORDS.filter((k) =>
    n.includes(normalize(k))
  ).length;
  if (receiptCount < 2) reasons.push(`✗ Chỉ có ${receiptCount} từ khóa hóa đơn (cần ≥2)`);

  return { pass: false, kind: null, reasons, failedAt: "unknown" };
}