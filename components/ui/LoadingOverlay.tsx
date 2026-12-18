import { LoaderCircle } from "lucide-react";

interface LoadingSpinnerProps {
  label?: string;
  className?: string;
}

export function LoadingSpinner({ label, className = "" }: LoadingSpinnerProps) {
  return (
    <div role="status" aria-live="polite" className={`flex items-center gap-2 text-[hsl(var(--muted-foreground))] ${className}`}>
      <LoaderCircle size={20} aria-hidden="true" className="shrink-0 animate-spin text-[hsl(var(--primary-strong))]" />
      {label && <span>{label}</span>}
      {!label && <span className="sr-only">Đang tải</span>}
    </div>
  );
}

export function LoadingOverlay({ label = "Đang tải..." }: LoadingSpinnerProps) {
  return (
    <div className="fixed inset-0 z-[9998] grid place-items-center bg-[hsl(var(--background))]/75 px-4 py-8 text-[hsl(var(--foreground))] backdrop-blur-sm">
      <div className="flex min-h-16 items-center gap-3 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]/95 px-5 py-4 shadow-xl">
        <LoaderCircle size={24} aria-hidden="true" className="shrink-0 animate-spin text-[hsl(var(--primary-strong))]" />
        <p role="status" aria-live="polite" className="text-sm font-medium">{label}</p>
      </div>
    </div>
  );
}
