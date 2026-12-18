"use client";

import type { ReactNode } from "react";

interface Props {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: Props) {
  return (
    <div className="flex flex-col items-center justify-center gap-2.5 rounded-[1.75rem] border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card))]/75 px-5 py-7 text-center shadow-[0_12px_30px_-24px_rgba(20,50,90,0.3)]">
      <div className="relative mb-1 flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-[1.5rem] bg-[#F5C0AC]/25 dark:bg-[#F5C0AC]/10">
        <img src="/images/piggy-bank.png" alt="" aria-hidden="true" className="h-[4.25rem] w-[4.25rem] object-contain drop-shadow-sm" />
        {icon && <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[hsl(var(--card))] bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]">{icon}</span>}
      </div>
      <p className="text-base font-bold text-[hsl(var(--foreground))]">
        {title}
      </p>
      {description && (
        <p className="max-w-xs text-sm leading-relaxed text-[hsl(var(--muted-foreground))]">
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
