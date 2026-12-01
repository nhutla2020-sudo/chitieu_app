"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, BarChart3, Search, Settings } from "lucide-react";

const TABS = [
  { href: "/", label: "Lịch", Icon: Calendar },
  { href: "/stats", label: "Thống kê", Icon: BarChart3 },
  { href: "/search", label: "Tìm", Icon: Search },
  { href: "/settings", label: "Cài đặt", Icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[hsl(var(--border))] bg-[hsl(var(--card))]/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-2xl">
        {TABS.map((t) => {
          const active = pathname === t.href;
          const { Icon } = t;
          return (
            <Link
              key={t.href}
              href={t.href}
              className={[
                "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition",
                active
                  ? "text-[hsl(var(--primary))]"
                  : "text-[hsl(var(--muted-foreground))]",
              ].join(" ")}
            >
              <span
                className={[
                  "flex h-7 w-7 items-center justify-center rounded-full transition",
                  active ? "bg-[hsl(var(--primary))]/10" : "",
                ].join(" ")}
              >
                <Icon size={18} strokeWidth={active ? 2.5 : 2} />
              </span>
              <span>{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}