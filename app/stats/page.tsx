"use client";

import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { useEffect, useMemo, useState } from "react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  ComposedChart, Line
} from "recharts";
import {
  ChevronLeft, ChevronRight, TrendingUp, TrendingDown, PieChart as PieIcon, CalendarDays, Wallet, Activity, Trophy
} from "lucide-react";
import { useTransactionStore } from "@/lib/store/transactions";
import { useWalletStore } from "@/lib/store/wallets"; // ✅ Thêm import ví
import { formatVND, formatDateVN } from "@/lib/format"; // ✅ Thêm formatDateVN
import { getCategoryName } from "@/lib/ocr/categoryMapper"; // ✅ Thêm getCategoryName
import { EmptyState } from "@/components/ui/EmptyState";
import { TransactionSearch } from "@/components/transaction/TransactionSearch";
import { LoadingSpinner } from "@/components/ui/LoadingOverlay";

const COLORS = ["#3B6FA8", "#8DB8F0", "#F5C0AC", "#6E9CCF", "#D99C82", "#AFC9E8", "#B77E69", "#7397BD", "#E7B7A3"];

export default function StatsPage() {
  const transactions = useTransactionStore((s) => s.transactions);
  const categories = useTransactionStore((s) => s.categories); 
  const load = useTransactionStore((s) => s.load);
  const loading = useTransactionStore((s) => s.loading);

  // ✅ Lấy thêm dữ liệu Ví
  const wallets = useWalletStore((s) => s.wallets);
  const loadWallets = useWalletStore((s) => s.load);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  useEffect(() => {
    load();
    loadWallets(); // ✅ Load ví
  }, [load, loadWallets]);

  const ym = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`;

  const monthly = useMemo(
    () => transactions.filter((t) => t.date.startsWith(ym)),
    [transactions, ym]
  );

  const { income, expense, balance } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const t of monthly) {
      if (t.type === "income") inc += t.amount;
      else if (t.type === "expense") exp += t.amount;
    }
    return { income: inc, expense: exp, balance: inc - exp };
  }, [monthly]);

  // === 1. Dữ liệu Biểu đồ tròn (Chi theo danh mục) ===
  const pieData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of monthly) {
      if (t.type !== "expense") continue;
      map[t.category] = (map[t.category] ?? 0) + t.amount;
    }
    return Object.entries(map)
      .map(([id, value]) => {
        const name = getCategoryName(id, categories);
         return { name, value };
      })
      .sort((a, b) => b.value - a.value);
  }, [monthly, categories]);

  // === 2. Dữ liệu Biểu đồ cột (Chỉ lấy các ngày có giao dịch) ===
  const barData = useMemo(() => {
    const byDay: Record<number, { income: number; expense: number }> = {};
    for (const t of monthly) {
      const day = parseInt(t.date.slice(8, 10), 10);
      if (!byDay[day]) byDay[day] = { income: 0, expense: 0 };
      if (t.type === "income") byDay[day].income += t.amount;
      else if (t.type === "expense") byDay[day].expense += t.amount;
    }
    
    return Object.entries(byDay)
      .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
      .map(([day, v]) => ({
        day: `N${day}`,
        Thu: v.income,
        Chi: v.expense,
      }));
  }, [monthly]);

  // === 3. Thống kê nhanh ===
  const stats = useMemo(() => {
    const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
    const avgPerDay = expense / daysInMonth;
    
    let maxExpenseDay = { day: 0, amount: 0 };
    for (const t of monthly) {
      if (t.type === "expense" && t.amount > maxExpenseDay.amount) {
        maxExpenseDay = { day: parseInt(t.date.slice(8, 10), 10), amount: t.amount };
      }
    }
    return { avgPerDay, maxExpenseDay };
  }, [monthly, expense, currentMonth]);

  // ==========================================
  // ✅ PHẦN MỚI THÊM VÀO (Tính toán)
  // ==========================================

  // 4. Dữ liệu so sánh Tháng này vs Tháng trước
    // 4. Dữ liệu so sánh Tháng này vs Tháng trước (Theo từng ngày)
  const compareData = useMemo(() => {
    const lastMonthDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
    const lastYm = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, "0")}`;
    
    // Lấy số ngày của tháng hiện tại (VD: 31 ngày)
    const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
    
    const data = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dayStr = String(day).padStart(2, "0");
      const currentDateStr = `${ym}-${dayStr}`;
      const lastDateStr = `${lastYm}-${dayStr}`;

      let currIncome = 0;
      let currExpense = 0;
      let lastExpense = 0;

      transactions.forEach((t) => {
        // Tính Thu/Chi tháng này
        if (t.date === currentDateStr) {
          if (t.type === "income") currIncome += t.amount;
          if (t.type === "expense") currExpense += t.amount;
        }
        // Tính Chi tháng trước
        if (t.date === lastDateStr && t.type === "expense") {
          lastExpense += t.amount;
        }
      });

      data.push({
        day: `${day}`,
        "Thu nhập": currIncome,
        "Chi tiêu": currExpense,
        "Chi tháng trước": lastExpense,
      });
    }

    return data;
  }, [transactions, ym, currentMonth]);

  // 5. Thống kê số dư theo Ví
  const walletStats = useMemo(() => {
    return wallets.map((w) => {
      let inc = 0, exp = 0;
      transactions.forEach((t) => {
        if (t.walletId === w.id) {
          if (t.type === "income") inc += t.amount;
          if (t.type === "expense") exp += t.amount;
        }
      });
      return { ...w, income: inc, expense: exp, balance: inc - exp };
    });
  }, [wallets, transactions]);

  // 6. Top 5 giao dịch lớn nhất
  const topTransactions = useMemo(() => {
    return monthly
      .filter((transaction) => transaction.type === "expense")
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }, [monthly]);

  // ==========================================

  const monthLabel = `Tháng ${currentMonth.getMonth() + 1}/${currentMonth.getFullYear()}`;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[hsl(var(--background))]">
        <LoadingSpinner label="Đang tải thống kê..." className="text-sm" />
      </main>
    );
  }

  return (
    <PullToRefresh onRefresh={async () => { await load(); await loadWallets(); }}>
      <main className="min-h-screen bg-transparent px-3 py-5 pb-28 sm:px-5">
        <div className="mx-auto max-w-2xl space-y-4">
          
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">Tổng quan tài chính</p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight text-[hsl(var(--foreground))]">Thống kê</h1>
            </div>
            <TransactionSearch transactions={transactions} categories={categories} />
          </div>

          {/* Header chọn tháng */}
          <div className="surface-card flex items-center justify-between p-2">
            <button
              onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
              aria-label="Tháng trước"
              className="soft-press flex h-11 w-11 items-center justify-center rounded-full text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
            >
              <ChevronLeft size={18} />
            </button>
            <h2 className="text-base font-semibold text-[hsl(var(--foreground))]">{monthLabel}</h2>
            <button
              onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
              aria-label="Tháng sau"
              className="soft-press flex h-11 w-11 items-center justify-center rounded-full text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* 3 ô tổng quan */}
          <div className="grid grid-cols-3 gap-2">
            <div className="surface-card flex flex-col items-center justify-center p-3">
              <p className="text-[10px] font-medium text-[hsl(var(--muted-foreground))] uppercase">Thu nhập</p>
              <p className="text-sm font-bold text-green-600 dark:text-green-400 mt-1">+{formatVND(income)}</p>
            </div>
            <div className="surface-card flex flex-col items-center justify-center p-3">
              <p className="text-[10px] font-medium text-[hsl(var(--muted-foreground))] uppercase">Chi tiêu</p>
              <p className="text-sm font-bold text-red-600 dark:text-red-400 mt-1">-{formatVND(expense)}</p>
            </div>
            <div className="surface-card flex flex-col items-center justify-center p-3">
              <p className="text-[10px] font-medium text-[hsl(var(--muted-foreground))] uppercase">Số dư</p>
              <p className={`text-sm font-bold mt-1 ${balance >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                {balance >= 0 ? "+" : ""}{formatVND(balance)}
              </p>
            </div>
          </div>


          {/* Thống kê nhanh */}
          {expense > 0 && (
            <div className="grid grid-cols-2 gap-2">
              <div className="surface-card flex items-center gap-3 p-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]">
                  <Activity size={16} />
                </div>
                <div>
                  <p className="text-[10px] text-[hsl(var(--muted-foreground))]">Trung bình/ngày</p>
                  <p className="text-sm font-bold text-[hsl(var(--foreground))]">{formatVND(stats.avgPerDay)}</p>
                </div>
              </div>
              <div className="surface-card flex items-center gap-3 p-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5C0AC]/35 text-[#8A5545] dark:bg-[#F5C0AC]/15 dark:text-[#F5C0AC]">
                  <CalendarDays size={16} />
                </div>
                <div>
                  <p className="text-[10px] text-[hsl(var(--muted-foreground))]">Tiêu nhiều nhất</p>
                  <p className="text-sm font-bold text-[hsl(var(--foreground))]">Ngày {stats.maxExpenseDay.day}</p>
                </div>
              </div>
            </div>
          )}

{/* Top 5 giao dịch */}
          <div className="surface-card p-4 sm:p-5">
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-[hsl(var(--foreground))]">
              <Trophy size={16} className="text-yellow-500" /> Top 5 giao dịch lớn nhất
            </h3>
            <div className="space-y-2">
              {topTransactions.length === 0 && (
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Chưa có giao dịch chi tiêu trong tháng này.</p>
              )}
              {topTransactions.map((t, index) => (
                <div key={t.id} className="flex items-center justify-between rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/65 p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white ${index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-slate-400' : index === 2 ? 'bg-amber-600' : 'bg-slate-300 dark:bg-slate-700'}`}>
                      {index + 1}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[hsl(var(--foreground))]">{t.note?.trim() || getCategoryName(t.category)}</p>
                      <p className="text-[10px] text-[hsl(var(--muted-foreground))]">{formatDateVN(t.date)} · {t.time || "00:00"}</p>
                    </div>
                  </div>
                  <span className="shrink-0 pl-2 text-sm font-bold text-red-600 dark:text-red-400">-{formatVND(t.amount)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Biểu đồ tròn: Cơ cấu chi tiêu */}
          <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-4 shadow-sm">
            <h3 className="mb-4 flex items-center gap-1.5 text-sm font-semibold text-[hsl(var(--foreground))]">
              <PieIcon size={16} className="text-[hsl(var(--primary-strong))]" /> Cơ cấu chi tiêu
            </h3>
            {pieData.length === 0 ? (
              <EmptyState icon={<PieIcon size={20} />} title="Chưa có chi tiêu" description="Thêm giao dịch để xem biểu đồ" />
            ) : (
              <>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%"
                        outerRadius={75} innerRadius={45} paddingAngle={3}
                      >
                        {pieData.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="hsl(var(--card))" strokeWidth={2} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v: number) => formatVND(v)}
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, color: "hsl(var(--foreground))", fontSize: 12 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="mt-4 space-y-3">
                  {pieData.map((d, i) => {
                    const pct = (d.value / expense) * 100;
                    return (
                      <div key={d.name} className="flex flex-col gap-1">
                        <div className="flex justify-between text-xs font-medium">
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                            <span className="text-[hsl(var(--foreground))]">{d.name}</span>
                          </div>
                          <span className="text-[hsl(var(--muted-foreground))]">{formatVND(d.value)} ({pct.toFixed(0)}%)</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[hsl(var(--muted))] overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: COLORS[i % COLORS.length] }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

   
          

          {/* ========================================== */}
          {/* ✅ PHẦN MỚI THÊM VÀO (Giao diện)           */}
          {/* ========================================== */}

           {/* Biểu đồ so sánh chi tiêu tháng này và tháng trước */}
<div className="surface-card p-4 sm:p-5">
  <div className="mb-4 flex items-center justify-between">
    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[hsl(var(--foreground))]">
      <TrendingUp size={16} className="text-[hsl(var(--primary-strong))]" /> So sánh chi tiêu
    </h3>
    <span className="text-[10px] text-[hsl(var(--muted-foreground))]">Tháng này vs Tháng trước</span>
  </div>

  <div className="h-64 w-full">
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={compareData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />

        <XAxis
          dataKey="day"
          tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
          tickLine={false}
          axisLine={false}
          interval={4}
        />

        <YAxis hide={true} />

        <Tooltip
          formatter={(v: number) => formatVND(v)}
          labelFormatter={(label) => `Ngày ${label}`}
          contentStyle={{
            background: "hsl(var(--card))",
            border: "1px solid hsl(var(--border))",
            borderRadius: 12,
            color: "hsl(var(--foreground))",
            fontSize: 12,
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          }}
          cursor={{ fill: "hsl(var(--muted))", opacity: 0.4 }}
        />
        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10 }} iconType="circle" iconSize={8} />

        {/* Chỉ còn cột Chi tiêu tháng này */}
          <Bar dataKey="Chi tiêu" fill="#E98585" radius={[4, 4, 0, 0]} maxBarSize={16} />

        {/* Đường Chi tháng trước: mảnh, đứt nét */}
        <Line
          type="monotone"
          dataKey="Chi tháng trước"
          stroke="#94a3b8"
          strokeWidth={1}
          strokeDasharray="2 3"
          dot={false}
          activeDot={{ r: 3 }}
          connectNulls
        />
      </ComposedChart>
    </ResponsiveContainer>
  </div>
</div>

          {/* Thống kê theo ví */}
          <div className="surface-card p-4 sm:p-5">
            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-[hsl(var(--foreground))]">
                <Wallet size={16} className="text-[hsl(var(--primary-strong))]" /> Thống kê theo Ví
            </h3>
            <div className="space-y-2">
              {walletStats.length === 0 && (
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Chưa có ví nào.</p>
              )}
              {walletStats.map((w) => (
                <div key={w.id} className="flex items-center justify-between rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--muted))]/65 p-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]">
                      <Wallet size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[hsl(var(--foreground))]">{w.name}</p>
                      <div className="flex gap-2 text-[10px]">
                        <span className="text-green-600 dark:text-green-400">Thu: {formatVND(w.income)}</span>
                        <span className="text-red-600 dark:text-red-400">Chi: {formatVND(w.expense)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold ${w.balance >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                      {formatVND(w.balance)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          

        </div>
      </main>
    </PullToRefresh>
  );
}
