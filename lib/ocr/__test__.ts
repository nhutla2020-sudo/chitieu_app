// Chạy: npx tsx lib/ocr/__test__.ts

import { isBankTransaction } from "./filter";
import { parseTransaction } from "./parser";
import { guessCategory } from "./categoryMapper";

const BANK_SAMPLES = [
  {
    name: "VCB - chuyển khoản đi",
    text: `VCB: TK 1234|GD: -500,000 VND 15/11/26 14:32. SD: 10,000,000. ND: HIGHLAND COFFEE Q1`,
    expect: true,
    expectAmount: 500000,
    expectType: "expense",
    expectBank: "VCB",
    expectCategory: "an_uong",
  },
  {
    name: "TCB - nhận lương",
    text: `Techcombank: Tai khoan 1903 biến động +2,500,000 VND luc 09:15 20/11/2026. Noi dung: LUONG THANG 11. So du: 15,200,000`,
    expect: true,
    expectAmount: 2500000,
    expectType: "income",
    expectBank: "TCB",
    expectCategory: "luong",
  },
  {
    name: "MB - thanh toán Shopee",
    text: `MB Bank: TK 0987 -1,200,000VND luc 18:45 22/11/26. GD: THANH TOAN SHOPEE. So du: 3,400,000`,
    expect: true,
    expectAmount: 1200000,
    expectType: "expense",
    expectBank: "MB",
    expectCategory: "mua_sam",
  },
  {
    name: "ACB - ghi nợ Grab",
    text: `ACB: Ghi no TK 123456 -350,000 VND 25/11/2026 12:00. ND: GRAB FOOD. SD: 8,000,000`,
    expect: true,
    expectAmount: 350000,
    expectType: "expense",
    expectBank: "ACB",
    expectCategory: "an_uong",
  },
];

const NOISE_SAMPLES = [
  { name: "Chat bạn bè", text: `Ê mai đi ăn không, tao chuyển mày 500k nhé.`, expect: false },
  { name: "Shopee", text: `Áo thun nam - Giá: 199.000đ. Giao dịch an toàn.`, expect: false },
  { name: "Meme", text: `Số dư tài khoản: 0đ. Khi bạn nghèo.`, expect: false },
  { name: "Tin tức", text: `Giá vàng tăng. Giao dịch chứng khoán sôi động.`, expect: false },
  { name: "Hóa đơn điện", text: `EVN: Hóa đơn tiền điện 850,000đ. Thanh toán trước 30/11.`, expect: false },
  { name: "Rỗng", text: ``, expect: false },
];

let passed = 0;
let failed = 0;
const failures: string[] = [];

function check(name: string, actual: unknown, expected: unknown, label: string) {
  const ok = actual === expected;
  if (ok) {
    passed++;
    console.log(`     ✅ ${label}: ${JSON.stringify(actual)}`);
  } else {
    failed++;
    failures.push(name);
    console.log(`     ❌ ${label}: kỳ vọng ${JSON.stringify(expected)}, thực tế ${JSON.stringify(actual)}`);
  }
}

console.log("\n🧪 TEST BỘ LỌC\n" + "=".repeat(60));

console.log("\n📗 NHÓM 1: Tin nhắn ngân hàng THẬT\n");
for (const tc of BANK_SAMPLES) {
  const r = isBankTransaction(tc.text);
  check(tc.name, r, tc.expect, "isBankTransaction");
}

console.log("\n📕 NHÓM 2: Ảnh linh tinh\n");
for (const tc of NOISE_SAMPLES) {
  const r = isBankTransaction(tc.text);
  check(tc.name, r, tc.expect, "isBankTransaction");
}

console.log("\n🔍 TEST PARSER\n" + "=".repeat(60));
for (const tc of BANK_SAMPLES) {
  console.log(`\n  📄 ${tc.name}`);
  const r = parseTransaction(tc.text);
  check(tc.name, r.amount, tc.expectAmount, "amount");
  check(tc.name, r.type, tc.expectType, "type");
  check(tc.name, r.bank, tc.expectBank, "bank");
  check(tc.name, r.category, tc.expectCategory, "category");
  console.log(`     📅 ${r.date} ${r.time} | confidence: ${(r.confidence * 100).toFixed(0)}%`);
}

console.log("\n🧠 TEST CATEGORY MAPPER\n" + "=".repeat(60));
const catTests = [
  { note: "HIGHLAND COFFEE", expect: "an_uong" },
  { note: "GRAB BIKE", expect: "di_chuyen" },
  { note: "SHOPEE PAY", expect: "mua_sam" },
  { note: "EVN HCMC", expect: "hoa_don" },
  { note: "NETFLIX", expect: "giai_tri" },
  { note: "LUONG THANG 11", expect: "luong" },
  { note: "abcxyz", expect: "khac" },
];
for (const t of catTests) {
  const r = guessCategory(t.note);
  check(t.note, r, t.expect, "category");
}

console.log("\n" + "=".repeat(60));
console.log(`\n📊 KẾT QUẢ: ${passed} PASS / ${failed} FAIL\n`);
if (failed === 0) {
  console.log("🎉 TẤT CẢ PASS!\n");
  process.exit(0);
} else {
  console.log("⚠️  CÓ LỖI CẦN SỬA:");
  failures.forEach((f) => console.log(`   - ${f}`));
  process.exit(1);
}