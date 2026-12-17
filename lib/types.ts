// =====================================================================
// Kiểu dữ liệu dùng chung cho toàn bộ app Chi Tiêu
// Tiền luôn lưu bằng SỐ NGUYÊN (đơn vị đồng) để tránh lỗi số thực.
// =====================================================================

/** Ngày dạng 'YYYY-MM-DD' (giờ địa phương, không phải UTC) */
export type DateKey = string;
/** Giờ dạng 'HH:mm' (24 giờ) */
export type TimeKey = string;

// ---------- Loại giao dịch, phương thức, nguồn ----------

export type TransactionType = "expense" | "income" | "transfer";

export type PaymentMethod = "cash" | "bank" | "card" | "ewallet" | "other";

export type TransactionSource = "manual" | "ocr" | "shortcut";

export const TYPE_LABELS: Record<TransactionType, string> = {
  expense: "Chi tiêu",
  income: "Thu nhập",
  transfer: "Chuyển khoản",
};

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Tiền mặt",
  bank: "Tài khoản ngân hàng",
  card: "Thẻ",
  ewallet: "Ví điện tử",
  other: "Khác",
};

// ---------- Danh mục ----------

export const EXPENSE_CATEGORIES = [
  "an_uong",
  "di_chuyen",
  "mua_sam",
  "nha_o",
  "hoa_don",
  "giai_tri",
  "suc_khoe",
  "giao_duc",
  "gia_dinh",
  "chi_khac",
] as const;

export const INCOME_CATEGORIES = [
  "luong",
  "thuong",
  "dau_tu",
  "ban_hang",
  "hoan_tien",
  "thu_khac",
] as const;

export const TRANSFER_CATEGORIES = ["chuyen_khoan"] as const;

export const CATEGORIES = [
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES,
  ...TRANSFER_CATEGORIES,
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  an_uong: "Ăn uống",
  di_chuyen: "Di chuyển",
  mua_sam: "Mua sắm",
  nha_o: "Nhà ở",
  hoa_don: "Hóa đơn & tiện ích",
  giai_tri: "Giải trí",
  suc_khoe: "Sức khỏe",
  giao_duc: "Giáo dục",
  gia_dinh: "Gia đình",
  chi_khac: "Chi khác",
  luong: "Lương",
  thuong: "Thưởng",
  dau_tu: "Đầu tư",
  ban_hang: "Bán hàng",
  hoan_tien: "Hoàn tiền",
  thu_khac: "Thu khác",
  chuyen_khoan: "Chuyển khoản",
};

// ---------- Ngân hàng ----------

export const BANKS = [
  "Vietcombank",
  "Techcombank",
  "MB Bank",
  "VPBank",
  "ACB",
  "BIDV",
  "TPBank",
  "VietinBank",
  "Sacombank",
  "VIB",
  "SHB",
  "HDBank",
  "OCB",
  "MSB",
  "Agribank",
  "SeABank",
  "Eximbank",
  "LPBank",
  "Khác",
] as const;

export type Bank = (typeof BANKS)[number];

// ---------- Giao dịch ----------

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number; // VNĐ, số nguyên
  category: string; // id category, VD "an_uong"
  date: string; // "YYYY-MM-DD"
  time: string; // "HH:mm"
  note?: string;
  method: PaymentMethod;
  bank?: string; // VD "VCB", "TCB"
  source: TransactionSource;
  imageId?: string; // key để lấy ảnh từ IndexedDB
  confidence?: number; // 0-1, chỉ có khi source = "ocr"/"shortcut"
  createdAt: string; // ISO string
  walletId?: string;
  imageBase64?: string;
}

/** Giao dịch như được lưu trong key 'tx' (không kèm ảnh) */
export type StoredTransaction = Omit<Transaction, "imageBase64">;

/** Dữ liệu để tạo giao dịch mới; id và createdAt do store sinh ra */
export type NewTransaction = Omit<Transaction, "id" | "createdAt">;

/** Dữ liệu cho phép sửa; không đổi được id và createdAt */
export type TransactionPatch = Partial<Omit<Transaction, "id" | "createdAt">>;

// ---------- Kiểm tra định dạng ngày giờ ----------

/** Đúng định dạng 'YYYY-MM-DD' và là ngày có thật (vd: loại '2026-02-30') */
export function isDateKey(value: string): value is DateKey {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(year, month - 1, day);
  return (
    d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day
  );
}

/** Đúng định dạng 'HH:mm' (00:00 đến 23:59) */
export function isTimeKey(value: string): value is TimeKey {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
export interface Wallet {
  id: string;
  name: string;
  type: "cash" | "ewallet" | "bank" | "credit";
  icon: string;
  color: string;
  initialBalance: number;
  createdAt: string;
}
export interface TransactionInput {
  type: TransactionType;
  amount: number;
  category: string;
  date: string;
  time: string;
  note?: string;
  method: PaymentMethod;
  bank?: string;
  source?: TransactionSource;
  confidence?: number;
  walletId?: string;
}

export type LoanDirection = "lent" | "borrowed";
export type LoanStatus = "open" | "settled";

export interface LoanRecord {
  id: string;
  direction: LoanDirection;
  person: string;
  amount: number;
  date: DateKey;
  dueDate?: DateKey;
  note?: string;
  status: LoanStatus;
  createdAt: string;
}

export interface MonthlyBillItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface MonthlyBill {
  id: string;
  title: string;
  month: string; // 'YYYY-MM'
  /** Ngày đến hạn cố định trong tháng; tùy chọn để đọc dữ liệu cũ. */
  paymentDay?: number;
  /** Ví/tài khoản được dùng để thanh toán. */
  walletId?: string;
  /** Số ngày nhắc trước ngày đến hạn; 0 hoặc undefined nghĩa là không nhắc. */
  reminderDays?: number;
  items: MonthlyBillItem[];
  discount: number;
  total: number;
  note?: string;
  createdAt: string;
}
