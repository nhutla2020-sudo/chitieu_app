"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, BarChart3, Search, Settings } from "lucide-react";
import { clsx } from "clsx";

const NAV_ITEMS = [
  { href: "/", icon: Calendar },
  { href: "/stats", icon: BarChart3 },
  { href: "/search", icon: Search },
  { href: "/settings", icon: Settings },
];

export function BottomBar() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pb-safe pointer-events-none">
      <nav
        className="relative w-full max-w-md mx-4 mb-3 rounded-[2rem] overflow-hidden pointer-events-auto
                   bg-white/30 dark:bg-black/40
                   backdrop-blur-xl backdrop-saturate-150
                   shadow-[0_8px_32px_rgba(0,0,0,0.15)]
                   ring-1 ring-white/40 dark:ring-white/10
                   border border-white/20 dark:border-white/5
                   transition-colors duration-300"
        style={{
          WebkitBackdropFilter: "blur(20px) saturate(150%)",
        }}
      >
        {/* Lớp Highlight trên cùng */}
        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/60 to-transparent dark:via-white/20" />

        <div className="flex items-center justify-around px-2 py-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className="group relative flex items-center justify-center w-[48px] h-[40px] rounded-xl transition-all duration-300"
              >
                {isActive && (
                  <div className="absolute inset-0 rounded-xl bg-white/20 dark:bg-white/10 shadow-sm ring-1 ring-white/30 transition-all" />
                )}

                <div
                  className={clsx(
                    "relative z-10 flex items-center justify-center transition-transform duration-300",
                    isActive
                      ? "text-teal-600 dark:text-teal-400 scale-110"
                      : "text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white"
                  )}
                >
                  <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                </div>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}