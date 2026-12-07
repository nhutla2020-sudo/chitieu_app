"use client";
import { PullToRefresh } from "@/components/ui/PullToRefresh";

import { useEffect, useMemo, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  PieChart as PieIcon,
} from "lucide-react";
import { useTransactionStore } from "@/lib/store/transactions";
import { formatVND } from "@/lib/format";
import { CATEGORIES } from "@/lib/ocr/categoryMapper";
import { EmptyState } from "@/components/ui/EmptyState";

const COLORS = [
  "#2563eb",
  "#ef4444",
  "#22c55e",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
  "#f97316",
];

export default function StatsPage() {
  const transactions = useTransactionStore((s) => s.transactions);
  const load = useTransactionStore((s) => s.load);
  const loading = useTransactionStore((s) => s.loading);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  useEffect(() => {
    load();
  }, [load]);

  const ym = `${currentMonth.getFullYear()}-${String(
    currentMonth.getMonth() + 1
  ).padStart(2, "0")}`;

  const monthly = useMemo(
    () => transactions.filter((t) => t.date.startsWith(ym)),
    [transactions, ym]
  );

  const { income, expense } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const t of monthly) {
      if (t.type === "income") inc += t.amount;
      else if (t.type === "expense") exp += t.amount;
    }
    return { income: inc, expense: exp };
  }, [monthly]);

  // Pie data: chi theo danh mục
  const pieData = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of monthly) {
      if (t.type !== "expense") continue;
      map[t.category] = (map[t.category] ?? 0) + t.amount;
    }
    return Object.entries(map)
      .map(([id, value]) => {
        const cat = CATEGORIES.find((c) => c.id === id);
        return { name: cat?.name ?? id, value };
      })
      .sort((a, b) => b.value - a.value);
  }, [monthly]);

  // Bar data: thu/chi theo ngày trong tháng
  const barData = useMemo(() => {
    const daysInMonth = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() + 1,
      0
    ).getDate();

    const byDay: Record<number, { income: number; expense: number }> = {};
    for (let d = 1; d <= daysInMonth; d++) {
      byDay[d] = { income: 0, expense: 0 };
    }

    for (const t of monthly) {
      const day = parseInt(t.date.slice(8, 10), 10);
      if (!byDay[day]) continue;
      if (t.type === "income") byDay[day].income += t.amount;
      else if (t.type === "expense") byDay[day].expense += t.amount;
    }

    return Object.entries(byDay).map(([day, v]) => ({
      day: `N${day}`,
      Thu: v.income,
      Chi: v.expense,
    }));
  }, [monthly, currentMonth]);

  const monthLabel = `Tháng ${currentMonth.getMonth() + 1}/${currentMonth.getFullYear()}`;
  const balance = income - expense;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-[hsl(var(--muted-foreground))]">Đang tải…</p>
      </main>
    );
  }

  return (
    <PullToRefresh onRefresh={load}>
    <main className="min-h-screen bg-[hsl(var(--background))] px-3 py-4">
      <div className="mx-auto max-w-2xl space-y-3">
        <h1 className="mb-4 text-2xl font-bold text-teal-600 dark:text-teal-400">
          Thống kê
        </h1>

        {/* Header tháng */}
        <div className="flex items-center justify-between rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-2">
          <button
            onClick={() =>
              setCurrentMonth(
                new Date(
                  currentMonth.getFullYear(),
                  currentMonth.getMonth() - 1,
                  1
                )
              )
            }
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
          >
            <ChevronLeft size={18} />
          </button>
          <h2 className="text-base font-semibold text-[hsl(var(--foreground))]">
            {monthLabel}
          </h2>
          <button
            onClick={() =>
              setCurrentMonth(
                new Date(
                  currentMonth.getFullYear(),
                  currentMonth.getMonth() + 1,
                  1
                )
              )
            }
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))]"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* 3 ô tổng */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3">
            <p className="text-[10px] text-[hsl(var(--muted-foreground))]">
              Thu
            </p>
            <p className="text-sm font-bold !text-green-600">
              +{formatVND(income)}
            </p>
          </div>
          <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3">
            <p className="text-[10px] text-[hsl(var(--muted-foreground))]">
              Chi
            </p>
            <p className="text-sm font-bold !text-red-600">
              -{formatVND(expense)}
            </p>
          </div>
          <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3">
            <p className="text-[10px] text-[hsl(var(--muted-foreground))]">
              Dư
            </p>
            <p
              className={[
                "text-sm font-bold",
                balance >= 0 ? "!text-green-600" : "!text-red-600",
              ].join(" ")}
            >
              {balance >= 0 ? "+" : ""}
              {formatVND(balance)}
            </p>
          </div>
        </div>

        {/* Pie chart: chi theo danh mục */}
        <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[hsl(var(--foreground))]">
            <PieIcon size={16} /> Chi theo danh mục
          </h3>
          {pieData.length === 0 ? (
            <EmptyState
              icon={<PieIcon size={20} />}
              title="Chưa có chi tiêu"
              description="Thêm giao dịch để xem biểu đồ"
            />
          ) : (
            <>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      innerRadius={45}
                      paddingAngle={2}
                    >
                      {pieData.map((_, i) => (
                        <Cell
                          key={i}
                          fill={COLORS[i % COLORS.length]}
                          stroke="hsl(var(--card))"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: number) => formatVND(v)}
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: 8,
                        color: "hsl(var(--foreground))",
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-1">
                {pieData.map((d, i) => {
                  const pct = (d.value / expense) * 100;
                  return (
                    <div
                      key={d.name}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        />
                        <span className="text-[hsl(var(--foreground))]">
                          {d.name}
                        </span>
                      </div>
                      <span className="text-[hsl(var(--muted-foreground))]">
                        {formatVND(d.value)} · {pct.toFixed(0)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Bar chart: thu/chi theo ngày */}
        <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-3">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[hsl(var(--foreground))]">
            <TrendingUp size={16} /> Thu / Chi theo ngày
          </h3>
          {monthly.length === 0 ? (
            <EmptyState
              icon={<TrendingDown size={20} />}
              title="Chưa có dữ liệu"
              description="Thêm giao dịch để xem biểu đồ"
            />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} barGap={2}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(var(--border))"
                  />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    tickLine={false}
                    axisLine={false}
                    interval={2}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) =>
                      v >= 1000000
                        ? `${v / 1000000}tr`
                        : v >= 1000
                        ? `${v / 1000}k`
                        : v
                    }
                  />
                  <Tooltip
                    formatter={(v: number) => formatVND(v)}
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 8,
                      color: "hsl(var(--foreground))",
                      fontSize: 12,
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 11 }}
                    iconType="circle"
                    iconSize={8}
                  />
                  <Bar dataKey="Thu" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Chi" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </main>
    </PullToRefresh>
  );
}