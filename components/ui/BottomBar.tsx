"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Calendar, Receipt, Settings } from "lucide-react";
import { clsx } from "clsx";

const NAV_ITEMS = [
  { href: "/", label: "Lịch", icon: Calendar },
  { href: "/stats", label: "Thống kê", icon: BarChart3 },
  { href: "/settings", label: "Cài đặt", icon: Settings },
];

export function BottomBar() {
  const pathname = usePathname();
  const isInvoiceActive = pathname.startsWith("/monthly-bills") || pathname.startsWith("/loans");

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-3"
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)" }}
    >
      <div className="relative w-full max-w-md">
        <nav
          aria-label="Điều hướng chính"
          className="pointer-events-auto rounded-[1.5rem] border border-[hsl(var(--border))]/80 bg-[hsl(var(--card))]/90 shadow-[0_16px_40px_-18px_rgba(10,28,55,0.38)] backdrop-blur-xl backdrop-saturate-150 transition-colors"
          style={{ WebkitBackdropFilter: "blur(20px) saturate(150%)" }}
        >
          <div className="grid grid-cols-4 items-center px-1 py-1.5">
            {NAV_ITEMS.slice(0, 2).map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-medium transition-colors sm:text-xs",
                    active
                      ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-md shadow-blue-950/10"
                      : "text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))]"
                  )}
                >
                  <Icon size={18} strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <Link
              href="/monthly-bills"
              aria-current={isInvoiceActive ? "page" : undefined}
              className={clsx(
                "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-medium transition-colors sm:text-xs",
                isInvoiceActive
                  ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-md shadow-blue-950/10"
                  : "text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))]"
              )}
            >
              <span className="flex items-center">
                <Receipt size={18} strokeWidth={isInvoiceActive ? 2.5 : 2} aria-hidden="true" />
              </span>
              <span>Hóa đơn</span>
            </Link>

            {NAV_ITEMS.slice(2).map((item) => {
              const active = pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-medium transition-colors sm:text-xs",
                    active
                      ? "bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] shadow-md shadow-blue-950/10"
                      : "text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))]"
                  )}
                >
                  <Icon size={18} strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
