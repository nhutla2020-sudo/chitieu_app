"use client";

import { useEffect, useState } from "react";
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
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (!open) {
      setEntered(false);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const frame = window.requestAnimationFrame(() => setEntered(true));
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(frame);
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
          className={`w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-b-0 border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] shadow-[0_-18px_60px_rgba(5,18,40,0.28)] transition-transform duration-300 ease-out ${className}`}
          style={{
            maxHeight: "95dvh",
            paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)",
            transform: entered ? "translateY(0)" : "translateY(100%)",
          }}
          onMouseDown={(event) => event.stopPropagation()}
          onTouchStart={(event) => event.stopPropagation()}
        >
          <div className="sticky top-0 z-10 border-b border-[hsl(var(--border))]/70 bg-[hsl(var(--card))]/95 px-4 pb-3 pt-2 backdrop-blur-xl">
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
          {children}
        </section>
      </div>
    </Portal>
  );
}
