"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { processOcrText, type PipelineResult } from "@/lib/ocr/pipeline";
import { OcrReviewModal } from "@/components/ocr/OcrReviewModal";
import { useTransactionStore } from "@/lib/store/transactions";
import type { TransactionInput } from "@/lib/types";
import { LoadingSpinner } from "@/components/ui/LoadingOverlay";

function OcrPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const add = useTransactionStore((s) => s.add);
  const load = useTransactionStore((s) => s.load);

  const [result, setResult] = useState<PipelineResult | null>(null);
  const [processed, setProcessed] = useState(false);

  function navigateHome() {
    window.dispatchEvent(new Event("app:navigation-start"));
    router.push("/");
  }

  useEffect(() => {
    load();

    const text = params.get("text");
    if (!text) {
      setProcessed(true);
      return;
    }

    const r = processOcrText(text);
    setResult(r);
    setProcessed(true);
  }, [params, load]);

  async function handleSave(input: TransactionInput, imageBase64: string) {
    await add(input, imageBase64 || undefined);
    navigateHome();
  }

  if (!processed) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <LoadingSpinner label="Đang xử lý dữ liệu..." />
      </main>
    );
  }

  if (!result) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="max-w-md rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 text-center">
          <p className="mb-4 text-sm">Không có dữ liệu để xử lý</p>
          <button
            onClick={navigateHome}
            className="rounded-md bg-[hsl(var(--primary))] px-4 py-2 text-sm text-[hsl(var(--primary-foreground))]"
          >
            Đóng
          </button>
        </div>
      </main>
    );
  }

  if (!result.ok) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="max-w-md rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 text-center">
          <p className="mb-2 text-3xl">🤔</p>
          <p className="mb-1 text-sm font-medium">Không phải biến động số dư</p>
          <p className="mb-4 text-xs text-[hsl(var(--muted-foreground))]">
            {result.reason}
          </p>
          <button
            onClick={navigateHome}
            className="rounded-md bg-[hsl(var(--primary))] px-4 py-2 text-sm text-[hsl(var(--primary-foreground))]"
          >
            Đóng
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <OcrReviewModal
        open={true}
        result={result.result ?? null}
        imageBase64={null}
        onClose={navigateHome}
        onSave={handleSave}
      />
    </main>
  );
}

export default function OcrPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          <LoadingSpinner label="Đang tải dữ liệu..." />
        </main>
      }
    >
      <OcrPageInner />
    </Suspense>
  );
}
