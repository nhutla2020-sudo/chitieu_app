// lib/ocr/categoryMapper.ts
// Mapping danh mục dựa trên keyword trong ghi chú giao dịch
// Normalize bỏ dấu tiếng Việt trước khi match

export interface Category {
  id: string;
  name: string;
  icon: string; // tên icon lucide
  color: string; // hex
  isDefault?: boolean;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: "an_uong",   name: "Ăn uống",    icon: "Utensils",       color: "#F97316", isDefault: true },
  { id: "di_chuyen", name: "Di chuyển",  icon: "Car",            color: "#3B82F6", isDefault: true },
  { id: "mua_sam",   name: "Mua sắm",    icon: "ShoppingBag",    color: "#EC4899", isDefault: true },
  { id: "hoa_don",   name: "Hóa đơn",    icon: "Receipt",        color: "#EAB308", isDefault: true },
  { id: "giai_tri",  name: "Giải trí",   icon: "Gamepad2",       color: "#8B5CF6", isDefault: true },
  { id: "suc_khoe",  name: "Sức khỏe",   icon: "Heart",          color: "#EF4444", isDefault: true },
  { id: "luong",     name: "Lương",      icon: "Wallet",         color: "#22C55E", isDefault: true },
  { id: "dau_tu",    name: "Đầu tư",     icon: "TrendingUp",     color: "#14B8A6", isDefault: true },
  { id: "khac",      name: "Khác",       icon: "MoreHorizontal", color: "#6B7280", isDefault: true },
];

/**
 * Bỏ dấu tiếng Việt + lowercase.
 * Dùng chung cho cả module này và các module khác (parser, filter...).
 */
export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

// Alias để tương thích code cũ (nếu có chỗ import { normalize })
export const normalize = normalizeText;

// Mapping keyword → category id (đã normalize, không dấu)
const KEYWORD_MAP: Record<string, string[]> = {
  an_uong: [
    "an", "uong", "com", "pho", "bun", "coffee", "cafe", "highlands",
    "starbucks", "quan an", "nha hang", "food", "grab food",
    "shopeefood", "befood", "baemin", "tra sua", "banh mi",
  ],
  di_chuyen: [
    "grab", "be", "xanh sm", "taxi", "xe", "bus", "tau", "may bay",
    "vietjet", "vna", "xang", "petrolimex", "vinfast", "gojek",
  ],
  mua_sam: [
    "shopee", "lazada", "tiki", "sendo", "mall", "sieu thi",
    "vinmart", "winmart", "coopmart", "bigc", "go!", "lotte mart",
  ],
  hoa_don: [
    "evn", "dien luc", "dien", "nuoc", "vnpt", "viettel", "fpt",
    "internet", "wifi", "truyen hinh", "cap", "hoadon",
  ],
  giai_tri: [
    "cgv", "lotte", "galaxy", "netflix", "spotify", "youtube",
    "game", "steam", "apple", "itunes", "phim", "cinema",
  ],
  suc_khoe: [
    "benh vien", "phong kham", "nha thuoc", "pharmacy", "thuoc",
    "vinmec", "medlatec", "bhyt", "y te", "suc khoe",
  ],
  luong: [
    "luong", "salary", "thuong", "bonus", "payroll", "tra luong",
    "income", "thu nhap",
  ],
  dau_tu: [
    "chung khoan", "co phieu", "ck", "ssi", "vps", "tcbs",
    "tien gui", "tiet kiem", "lai suat", "dau tu", "bitcoin", "crypto",
  ],
};

/**
 * Kiểm tra keyword có xuất hiện như một TỪ riêng trong text không.
 * Tránh lỗi "an" match nhầm trong "thang", "ban", "van"...
 */
function containsWord(text: string, keyword: string): boolean {
  // Escape ký tự đặc biệt trong keyword
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Word boundary: không có chữ/số xung quanh
  const re = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
  return re.test(text);
}

/**
 * Đoán danh mục dựa trên ghi chú giao dịch.
 * Trả về id category, mặc định "khac" nếu không khớp.
 *
 * @param note - Ghi chú giao dịch (vd: "HIGHLAND COFFEE", "GRAB", "SHOPEE")
 * @param categories - Danh sách danh mục hiện có (mặc định DEFAULT_CATEGORIES).
 *                     Truyền vào để tránh trả về id của danh mục đã bị xóa.
 */
export function guessCategory(
  note: string,
  categories: Category[] = DEFAULT_CATEGORIES
): string {
  if (!note) return "khac";
  const n = normalizeText(note);

  for (const [categoryId, keywords] of Object.entries(KEYWORD_MAP)) {
    // Bỏ qua nếu danh mục này không còn tồn tại (user đã xóa)
    if (!categories.some((c) => c.id === categoryId)) continue;

    for (const kw of keywords) {
      if (containsWord(n, kw)) {
        return categoryId;
      }
    }
  }
  return "khac";
}

/** Lấy thông tin category theo id (fallback về "khac") */
export function getCategory(
  id: string,
  categories: Category[] = DEFAULT_CATEGORIES
): Category {
  return (
    categories.find((c) => c.id === id) ??
    categories.find((c) => c.id === "khac") ??
    categories[categories.length - 1]
  );
}

/** Lấy tên hiển thị của danh mục theo id */
export function getCategoryName(
  id: string,
  categories: Category[] = DEFAULT_CATEGORIES
): string {
  return getCategory(id, categories).name;
}

/** Tìm danh mục theo id hoặc tên (không phân biệt dấu, hoa thường) */
export function findCategory(
  input: string,
  categories: Category[] = DEFAULT_CATEGORIES
): Category | undefined {
  const n = normalizeText(input);
  return categories.find(
    (c) => c.id === input || normalizeText(c.name) === n
  );
}

/**
 * @deprecated Dùng DEFAULT_CATEGORIES thay thế.
 * Giữ alias để code cũ không bị lỗi import.
 */
export const CATEGORIES = DEFAULT_CATEGORIES;