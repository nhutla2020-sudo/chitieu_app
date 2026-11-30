// =====================================================================
// BỘ LỌC THÔNG MINH: chỉ cho qua văn bản giống tin nhắn biến động số dư
// của ngân hàng. Phải đạt CẢ 3 điều kiện A, B, C:
//   A. Nhận diện được ngân hàng (detectBank).
//   B. Có mẫu số tiền: dấu +/- kèm số và đơn vị VND, hoặc
//      "số tiền / giao dịch / GD" kèm số.
//   C. Có ít nhất một từ khóa ngữ cảnh giao dịch (số dư, ghi có, ...).
// Thiếu bất kỳ điều kiện nào → từ chối (ảnh chat, Shopee, meme, web...).
// =====================================================================

import { detectBank, foldVietnamese } from "./banks";

/**
 * Chuẩn hóa văn bản để so khớp: bỏ dấu tiếng Việt, chữ thường, gộp mọi
 * khoảng trắng/xuống dòng thành 1 dấu cách (OCR hay ngắt dòng giữa chừng,
 * vd "số\ndư" vẫn khớp "so du").
 */
export function normalize(text: string): string {
  return foldVietnamese(text).replace(/\s+/g, " ").trim();
}

// ---------- Điều kiện B: mẫu số tiền ----------
// Hai regex gốc đã được viết lại cho văn bản ĐÃ BỎ DẤU (nên "vnđ|đ" → "vnd|d",
// "số tiền" → "so tien"). Cách này vẫn khớp cả khi OCR làm rơi dấu.
const AMOUNT_PATTERNS: readonly RegExp[] = [
  // Vd: "+1,500,000 VND", "-250.000đ"
  /[+\-]\s?[\d.,]{3,15}\s?(vnd|d)/,
  // Vd: "Số tiền: 500.000", "GD 200,000"
  /(so tien|giao dich|gd)[:\s]+[\d.,]{3,15}/,
];

// ---------- Điều kiện C: từ khóa ngữ cảnh ----------
const CONTEXT_KEYWORDS: readonly string[] = [
  "biến động số dư",
  "giao dịch",
  "gd:",
  "tk:",
  "tài khoản",
  "số dư",
  "ghi có",
  "ghi nợ",
  "chuyển khoản",
  "thanh toán",
  "nhận tiền",
  "trừ tiền",
  "cộng tiền",
  "credit",
  "debit",
].map(foldVietnamese);

/** Trả về đoạn văn bản khớp mẫu số tiền đầu tiên, hoặc null nếu không có */
function findAmountMatch(normalized: string): string | null {
  for (const pattern of AMOUNT_PATTERNS) {
    const m = pattern.exec(normalized);
    if (m) return m[0];
  }
  return null;
}

/** Các từ khóa ngữ cảnh có mặt trong văn bản */
function findContextKeywords(normalized: string): string[] {
  return CONTEXT_KEYWORDS.filter((k) => normalized.includes(k));
}

// ---------- API ----------

/** true chỉ khi văn bản đạt CẢ 3 điều kiện A, B, C */
export function isBankTransaction(text: string): boolean {
  if (detectBank(text) === null) return false; // A
  const normalized = normalize(text);
  if (findAmountMatch(normalized) === null) return false; // B
  return findContextKeywords(normalized).length > 0; // C
}

export type FilterStep = "A" | "B" | "C";

export interface FilterExplanation {
  pass: boolean;
  /** Mỗi điều kiện một dòng giải thích (tiếng Việt) để debug */
  reasons: string[];
  /** Điều kiện đầu tiên bị trượt theo thứ tự A → B → C; null nếu đạt hết */
  failedAt: FilterStep | null;
}

/** Giống isBankTransaction nhưng kiểm tra đủ 3 điều kiện và nói rõ lý do */
export function explainFilter(text: string): FilterExplanation {
  const normalized = normalize(text);
  const bank = detectBank(text);
  const amount = findAmountMatch(normalized);
  const context = findContextKeywords(normalized);

  const reasons: string[] = [
    bank !== null
      ? `A đạt: nhận diện được ngân hàng ${bank}`
      : "A trượt: không thấy tên/mã ngân hàng nào (VCB, TCB, MB, ACB...)",
    amount !== null
      ? `B đạt: có mẫu số tiền "${amount}"`
      : "B trượt: không có mẫu số tiền (+/- kèm VND, hoặc 'số tiền/giao dịch/GD' kèm số)",
    context.length > 0
      ? `C đạt: có từ khóa ngữ cảnh: ${context.join(", ")}`
      : "C trượt: không có từ khóa ngữ cảnh giao dịch (số dư, ghi có, chuyển khoản...)",
  ];

  let failedAt: FilterStep | null = null;
  if (bank === null) failedAt = "A";
  else if (amount === null) failedAt = "B";
  else if (context.length === 0) failedAt = "C";

  return { pass: failedAt === null, reasons, failedAt };
}
