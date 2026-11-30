// Mapping danh mục dựa trên keyword trong ghi chú giao dịch
// Normalize bỏ dấu tiếng Việt trước khi match

export interface Category {
  id: string;
  name: string;
  icon: string; // lucide-react icon name
}

export const CATEGORIES: Category[] = [
  { id: "an_uong", name: "Ăn uống", icon: "Utensils" },
  { id: "di_chuyen", name: "Di chuyển", icon: "Car" },
  { id: "mua_sam", name: "Mua sắm", icon: "ShoppingBag" },
  { id: "hoa_don", name: "Hóa đơn", icon: "Receipt" },
  { id: "giai_tri", name: "Giải trí", icon: "Gamepad2" },
  { id: "suc_khoe", name: "Sức khỏe", icon: "Heart" },
  { id: "luong", name: "Lương", icon: "Wallet" },
  { id: "dau_tu", name: "Đầu tư", icon: "TrendingUp" },
  { id: "khac", name: "Khác", icon: "MoreHorizontal" },
];

// Bỏ dấu tiếng Việt + lowercase
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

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
 */
export function guessCategory(note: string): string {
  if (!note) return "khac";
  const n = normalize(note);

  for (const [categoryId, keywords] of Object.entries(KEYWORD_MAP)) {
    for (const kw of keywords) {
      // Đổi từ includes() sang containsWord() để tránh match nhầm substring
      if (containsWord(n, kw)) {
        return categoryId;
      }
    }
  }
  return "khac";
}

/** Lấy thông tin category theo id */
export function getCategory(id: string): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}