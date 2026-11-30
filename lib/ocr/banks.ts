// =====================================================================
// Danh sách ngân hàng Việt Nam + nhận diện ngân hàng từ văn bản OCR
//
// Quy ước:
//   - `code`: mã viết tắt dùng nội bộ.
//   - `name`: tên hiển thị, TRÙNG với kiểu `Bank` trong lib/types.ts để
//     sau này gán thẳng vào Transaction.bank.
//   - `keywords`: mã viết tắt, tên thương hiệu, tên đầy đủ, kèm biến thể
//     không dấu (được sinh tự động bởi withUnaccented()).
// =====================================================================

import type { Bank } from "@/lib/types";

/**
 * Bỏ dấu tiếng Việt và chuyển về chữ thường.
 * NFD tách dấu ra khỏi chữ cái; riêng "đ" không phân rã được nên phải thay tay.
 */
export function foldVietnamese(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

export const BANK_CODES = [
  "VCB",
  "TCB",
  "MB",
  "ACB",
  "TPB",
  "BIDV",
  "VTB",
  "STB",
  "VPB",
  "AGR",
  "SHB",
  "HDB",
  "OCB",
  "EIB",
  "MSB",
  "SEABANK",
  "LPB",
] as const;

export type BankCode = (typeof BANK_CODES)[number];

export interface BankInfo {
  code: BankCode;
  name: Bank;
  keywords: string[];
}

/** Thêm biến thể không dấu cho từng từ khóa và loại bỏ trùng lặp */
function withUnaccented(...words: string[]): string[] {
  const all = words.flatMap((w) => [w.toLowerCase(), foldVietnamese(w)]);
  return Array.from(new Set(all));
}

export const BANKS: readonly BankInfo[] = [
  {
    code: "VCB",
    name: "Vietcombank",
    keywords: withUnaccented(
      "vcb",
      "vietcombank",
      "vietcom bank",
      "ngân hàng ngoại thương",
    ),
  },
  {
    code: "TCB",
    name: "Techcombank",
    keywords: withUnaccented(
      "tcb",
      "techcombank",
      "techcom bank",
      "ngân hàng kỹ thương",
    ),
  },
  {
    // "mb" rất ngắn nên có thể trùng đơn vị "MB" (megabyte); an toàn nhờ
    // isBankTransaction còn đòi thêm điều kiện B và C.
    code: "MB",
    name: "MB Bank",
    keywords: withUnaccented("mb", "mbbank", "mb bank", "ngân hàng quân đội"),
  },
  {
    code: "ACB",
    name: "ACB",
    keywords: withUnaccented("acb", "ngân hàng á châu"),
  },
  {
    code: "TPB",
    name: "TPBank",
    keywords: withUnaccented(
      "tpb",
      "tpbank",
      "tp bank",
      "ngân hàng tiên phong",
    ),
  },
  {
    code: "BIDV",
    name: "BIDV",
    keywords: withUnaccented("bidv", "ngân hàng đầu tư và phát triển"),
  },
  {
    code: "VTB",
    name: "VietinBank",
    keywords: withUnaccented(
      "vtb",
      "vietinbank",
      "vietin bank",
      "ngân hàng công thương",
    ),
  },
  {
    code: "STB",
    name: "Sacombank",
    keywords: withUnaccented(
      "stb",
      "sacombank",
      "sacom bank",
      "ngân hàng sài gòn thương tín",
    ),
  },
  {
    code: "VPB",
    name: "VPBank",
    keywords: withUnaccented(
      "vpb",
      "vpbank",
      "vp bank",
      "ngân hàng việt nam thịnh vượng",
    ),
  },
  {
    code: "AGR",
    name: "Agribank",
    keywords: withUnaccented(
      "agr",
      "agribank",
      "agri bank",
      "ngân hàng nông nghiệp",
    ),
  },
  {
    code: "SHB",
    name: "SHB",
    keywords: withUnaccented("shb", "ngân hàng sài gòn hà nội"),
  },
  {
    code: "HDB",
    name: "HDBank",
    keywords: withUnaccented(
      "hdb",
      "hdbank",
      "hd bank",
      "ngân hàng phát triển thành phố hồ chí minh",
    ),
  },
  {
    code: "OCB",
    name: "OCB",
    keywords: withUnaccented("ocb", "ngân hàng phương đông"),
  },
  {
    code: "EIB",
    name: "Eximbank",
    keywords: withUnaccented(
      "eib",
      "eximbank",
      "exim bank",
      "ngân hàng xuất nhập khẩu",
    ),
  },
  {
    code: "MSB",
    name: "MSB",
    keywords: withUnaccented("msb", "maritime bank", "ngân hàng hàng hải"),
  },
  {
    code: "SEABANK",
    name: "SeABank",
    keywords: withUnaccented(
      "seabank",
      "sea bank",
      "seab",
      "ngân hàng đông nam á",
    ),
  },
  {
    code: "LPB",
    name: "LPBank",
    keywords: withUnaccented(
      "lpb",
      "lpbank",
      "lp bank",
      "lienvietpostbank",
      "lienviet",
      "ngân hàng bưu điện liên việt",
    ),
  },
];

// ---------- Nhận diện ngân hàng ----------

const escapeRegExp = (s: string): string =>
  s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

interface KeywordPattern {
  keyword: string;
  regex: RegExp;
}

interface BankMatcher {
  code: BankCode;
  patterns: KeywordPattern[];
}

/**
 * Biên dịch sẵn regex cho từng từ khóa. Từ khóa phải đứng RIÊNG thành một
 * từ (hai bên không phải chữ/số) để "mb" không khớp nhầm trong "number",
 * "acb" không khớp trong "tacbe"...
 */
const MATCHERS: readonly BankMatcher[] = BANKS.map((bank) => ({
  code: bank.code,
  patterns: bank.keywords.map((raw) => {
    const keyword = foldVietnamese(raw);
    return {
      keyword,
      regex: new RegExp(`(^|[^a-z0-9])${escapeRegExp(keyword)}(?![a-z0-9])`),
    };
  }),
}));

/**
 * Tìm ngân hàng trong văn bản (có dấu hay không dấu, hoa hay thường đều được).
 * Nếu văn bản nhắc nhiều ngân hàng (vd: chuyển từ VCB sang TCB) thì chọn ngân
 * hàng xuất hiện SỚM NHẤT, vì ngân hàng gửi tin thường đứng đầu tin nhắn.
 * Cùng vị trí thì ưu tiên từ khóa dài hơn.
 */
export function detectBank(text: string): BankCode | null {
  const folded = foldVietnamese(text);
  let best: { code: BankCode; start: number; length: number } | null = null;

  for (const matcher of MATCHERS) {
    for (const { keyword, regex } of matcher.patterns) {
      const m = regex.exec(folded);
      if (!m) continue;
      // m[1] là ký tự ngăn cách đứng trước từ khóa (hoặc rỗng nếu ở đầu chuỗi)
      const start = m.index + (m[1] ?? "").length;
      const isBetter =
        best === null ||
        start < best.start ||
        (start === best.start && keyword.length > best.length);
      if (isBetter) best = { code: matcher.code, start, length: keyword.length };
    }
  }
  return best ? best.code : null;
}

/** Lấy thông tin ngân hàng theo mã (dùng để đổi code → tên hiển thị) */
export function getBankInfo(code: BankCode): BankInfo | undefined {
  return BANKS.find((b) => b.code === code);
}
