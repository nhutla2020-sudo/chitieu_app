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

export function BottomNav() {
  const pathname = usePathname();

  return (
    // ✅ Lớp bọc ngoài cùng: Cố định ở đáy, tạo khoảng trống 2 bên (giúp thanh lơ lửng)
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pb-safe">
      <nav className="w-full max-w-md mx-4 mb-4 rounded-3xl overflow-hidden 
                      /* ✅ Hiệu ứng Liquid Glass */
                      bg-white/60 dark:bg-black/50 
                      backdrop-blur-2xl 
                      shadow-[0_8px_32px_rgba(0,0,0,0.15)] 
                      ring-1 ring-white/50 dark:ring-white/10">
        
        {/* Lớp Highlight bên trên (tạo cảm giác khối kính dày) */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent dark:via-white/20" />

        <div className="flex items-center justify-around px-2 py-2">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className="group relative flex flex-col items-center justify-center gap-1 w-16 h-14 rounded-2xl transition-all duration-300"
              >
                {/* ✅ Hiệu ứng Active (Viên thuốc kính bao quanh icon) */}
                {isActive && (
                  <div className="absolute inset-0 rounded-2xl bg-white/50 dark:bg-white/10 shadow-sm ring-1 ring-black/5 dark:ring-white/10 transition-all" />
                )}

                {/* Icon */}
                <div className={clsx(
                  "relative z-10 flex items-center justify-center transition-transform duration-300",
                  isActive ? "text-teal-600 dark:text-teal-400 scale-110" : "text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200"
                )}>
                  <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                </div>

                {/* Chữ Label */}
                <span className={clsx(
                  "relative z-10 text-[10px] font-medium transition-colors duration-300",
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