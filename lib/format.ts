// Helper format tiền VNĐ và ngày tháng

/** 1500000 → "1.500.000 ₫" */
export function formatVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount) + " ₫";
}

/** 1500000 → "1.5tr" hoặc "500k" (rút gọn cho chip lịch) */
export function formatCompact(amount: number): string {
  if (amount >= 1_000_000) {
    const m = amount / 1_000_000;
    return (m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)) + "tr";
  }
  if (amount >= 1_000) {
    const k = amount / 1_000;
    return (k % 1 === 0 ? k.toFixed(0) : k.toFixed(0)) + "k";
  }
  return amount.toString();
}

/** "2026-12-01" → "01/12/2026" */
export function formatDateVN(date: string): string {
  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
}

/** Date → "YYYY-MM-DD" (giờ local, không bị lệch timezone) */
export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}