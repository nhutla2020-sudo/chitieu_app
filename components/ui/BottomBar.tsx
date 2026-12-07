"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, BarChart3, Search, Settings } from "lucide-react";

const TABS = [
  { href: "/", label: "Lịch", icon: Calendar },
  { href: "/stats", label: "Thống kê", icon: BarChart3 },
  { href: "/search", label: "Tìm", icon: Search },
  { href: "/settings", label: "Cài đặt", icon: Settings },
];

export function BottomBar() {
  const pathname = usePathname();

  if (pathname === "/ocr") return null;

  return (
    // ✅ Sửa lại khoảng cách đáy (pb) để không bị dính sát màn hình
    <nav className="fixed bottom-0 left-0 right-0 z-[999] px-4 pb-6 pt-2 pointer-events-none">
      
      {/* ✅ Khung Liquid Glass chuẩn */}
      <div className="
        relative mx-auto flex h-[68px] max-w-md items-center justify-around overflow-hidden rounded-3xl 
        bg-white/70 border border-white/40 shadow-[0_8px_30px_rgba(0,0,0,0.12)] 
        dark:bg-slate-900/70 dark:border-white/10 dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)]
        backdrop-blur-2xl pointer-events-auto
      ">
        
        {/* Ánh sáng phản chiếu phía trên */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/40 to-transparent dark:from-white/5" />

        {TABS.map((tab) => {
          const active = pathname === tab.href;
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={[
                "relative flex h-12 w-16 flex-col items-center justify-center gap-1 rounded-2xl transition-all duration-300 ease-out z-10",
                active
                  ? // Nút đang chọn: Nền xanh ngọc nhạt, viền mờ, đổ bóng
                    "bg-teal-50 border border-teal-100 shadow-sm dark:bg-teal-500/20 dark:border-teal-500/30 scale-105"
                  : // Nút bình thường
                    "hover:bg-slate-100/50 dark:hover:bg-white/5 active:scale-95",
              ].join(" ")}
            >
              <Icon
                className={[
                  "h-5 w-5 transition-colors",
                  active
                    ? "text-teal-600 dark:text-teal-400"
                    : "text-slate-500 dark:text-slate-400",
                ].join(" ")}
              />
              <span
                className={[
                  "text-[10px] font-medium transition-colors",
                  active
                    ? "text-teal-600 dark:text-teal-400 font-bold"
                    : "text-slate-500 dark:text-slate-400",
                ].join(" ")}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}