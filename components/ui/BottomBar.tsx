"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, BarChart3, Search, Settings } from "lucide-react";
import { clsx } from "clsx";

const NAV_ITEMS = [
  { href: "/", label: "Lịch", icon: Calendar },
  { href: "/stats", label: "Thống kê", icon: BarChart3 },
  { href: "/search", label: "Tìm", icon: Search },
  { href: "/settings", label: "Cài đặt", icon: Settings },
];

export function BottomBar() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pb-safe pointer-events-none">
      
      <nav className="relative w-full max-w-md mx-4 mb-5 rounded-[2.5rem] overflow-hidden pointer-events-auto
                      /* ✅ 1. Nền siêu trong suốt (chỉ 20% ở Light, 5% ở Dark) */
                      bg-white/20 dark:bg-white/5
                      
                      /* ✅ 2. Blur cực mạnh + Tăng bão hòa màu (saturate) để đồ vật bên dưới rực rỡ hơn */
                      backdrop-blur-3xl backdrop-saturate-200
                      
                      /* ✅ 3. Viền kính phát sáng */
                      shadow-[0_8px_32px_rgba(0,0,0,0.15)] 
                      ring-1 ring-white/60 dark:ring-white/20
                      border border-white/30 dark:border-white/10">
        
        {/* Lớp Highlight trên cùng */}
        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/80 to-transparent dark:via-white/40" />

        <div className="flex items-center justify-around px-2 py-2.5">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className="group relative flex flex-col items-center justify-center gap-1 w-[60px] h-[52px] rounded-2xl transition-all duration-300"
              >
                {/* Nút Active: Nền siêu trong suốt */}
                {isActive && (
                  <div className="absolute inset-0 rounded-2xl bg-white/30 dark:bg-white/10 shadow-[0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-white/50 dark:ring-white/20 transition-all" />
                )}

                <div className={clsx(
                  "relative z-10 flex items-center justify-center transition-transform duration-300",
                  isActive ? "text-teal-600 dark:text-teal-400 scale-110 -translate-y-0.5" : "text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white"
                )}>
                  <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                </div>

                <span className={clsx(
                  "relative z-10 text-[10px] font-semibold transition-colors duration-300",
                  isActive ? "text-teal-600 dark:text-teal-400" : "text-slate-500 dark:text-slate-400"
                )}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}