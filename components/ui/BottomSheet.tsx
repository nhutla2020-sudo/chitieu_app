"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { Portal } from "@/components/ui/Portal";

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export function BottomSheet({
  open,
  title,
  onClose,
  children,
  className = "",
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <Portal>
      <div
        className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/55 backdrop-blur-sm transition-opacity duration-200"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        onTouchStart={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={`flex h-[75vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-b-0 border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] shadow-[0_-18px_60px_rgba(57,99,148,0.20)] ${className}`}
          style={{
            height: "75vh",
            maxHeight: "75dvh",
          }}
          onMouseDown={(event) => event.stopPropagation()}
          onTouchStart={(event) => event.stopPropagation()}
        >
          <div className="z-10 shrink-0 border-b border-[hsl(var(--border))]/70 bg-[hsl(var(--card))]/95 px-4 pb-2 pt-2 backdrop-blur-xl">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[hsl(var(--muted-foreground))]/30" />
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng biểu mẫu"
                className="soft-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))] transition hover:text-[hsl(var(--foreground))]"
              >
                <X size={18} />
              </button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden pb-[max(env(safe-area-inset-bottom),0.5rem)]">
            {children}
          </div>
        </section>
      </div>
    </Portal>
  );
}
