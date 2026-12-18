"use client";

import { ReactNode } from "react";
import { RefreshCw, ArrowDown } from "lucide-react";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";

interface Props {
  onRefresh: () => Promise<void>;
  children: ReactNode;
}

export function PullToRefresh({ onRefresh, children }: Props) {
  const { pullDistance, refreshing, threshold } = usePullToRefresh({
    onRefresh,
  });

  const visible = pullDistance > 0 || refreshing;
  const progress = Math.min(pullDistance / threshold, 1);

  return (
    <div
      style={{
        transform: `translateY(${refreshing ? threshold / 2 : pullDistance}px)`,
        transition:
          pullDistance === 0 && !refreshing ? "transform 0.3s ease" : "none",
      }}
    >
      {/* Indicator */}
      {visible && (
        <div
          className="pointer-events-none fixed left-1/2 z-50 -translate-x-1/2"
          style={{
            top: `max(env(safe-area-inset-top), 12px)`,
            opacity: refreshing ? 1 : Math.max(progress, 0.3),
          }}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[hsl(var(--card))] shadow-lg ring-1 ring-[hsl(var(--border))]">
            {refreshing ? (
              <RefreshCw
                size={18}
                className="animate-spin text-[hsl(var(--primary-strong))]"
              />
            ) : (
              <ArrowDown
                size={18}
                className="text-[hsl(var(--primary-strong))]"
                style={{
                  transform: `rotate(${progress >= 1 ? 180 : 0}deg)`,
                  transition: "transform 0.2s ease",
                }}
              />
            )}
          </div>
        </div>
      )}

      {children}
    </div>
  );
}
