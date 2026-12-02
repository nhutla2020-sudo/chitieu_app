"use client";
import { Camera, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Portal } from "@/components/ui/Portal";
import {
  runOcrFromImage,
  processOcrText,
  type OcrProgress,
  type PipelineResult,
} from "@/lib/ocr/pipeline";

interface OcrUploaderProps {
  open: boolean;
  onClose: () => void;
  onResult: (result: PipelineResult, imageBase64: string) => void;
}

export function OcrUploader({ open, onClose, onResult }: OcrUploaderProps) {
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        setError("Vui lòng chọn file ảnh");
        return;
      }
      setError("");
      setProgress({
        status: "loading",
        percent: 0,
        message: "Bắt đầu…",
      });

      try {
        // Đọc base64 để gửi kèm kết quả
        const base64 = await fileToBase64(file);

        // OCR
        const text = await runOcrFromImage(file, (p) => setProgress(p));

        // Xử lý
        setProgress({
          status: "parsing",
          percent: 95,
          message: "Đang phân tích…",
        });
        const result = processOcrText(text);

        if (!result.ok) {
          setProgress(null);
          setError(result.reason ?? "Không nhận diện được giao dịch");
          return;
        }

        onResult(result, base64);
        setProgress(null);
        onClose();
      } catch (err) {
        console.error(err);
        setProgress(null);
        setError(
          err instanceof Error ? err.message : "Có lỗi khi đọc ảnh, thử lại"
        );
      }
    },
    [onResult, onClose]
  );

  // Xử lý paste (Ctrl+V)
  useEffect(() => {
    if (!open) return;
    function onPaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleFile(file);
            return;
          }
        }
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [open, handleFile]);

  if (!open) return null;

  return (
    <Portal>
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl bg-[hsl(var(--card))] p-4 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Camera size={20} /> Từ ảnh chụp màn hình
          </h2>          
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm hover:bg-[hsl(var(--muted))]"
          >
            <X size={16} />
          </button>
        </div>

        {progress ? (
          <div className="py-6 text-center">
            <p className="mb-2 text-sm">{progress.message}</p>
            <div className="mx-auto h-2 w-full overflow-hidden rounded-full bg-[hsl(var(--muted))]">
              <div
                className="h-full bg-[hsl(var(--primary))] transition-all"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[hsl(var(--muted-foreground))]">
              Lần đầu cần tải bộ nhận dạng (~2MB), hơi lâu…
            </p>
          </div>
        ) : (
          <>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFile(file);
              }}
              onClick={() => inputRef.current?.click()}
              className={[
                "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition",
                dragging
                  ? "border-[hsl(var(--primary))] bg-[hsl(var(--primary))]/5"
                  : "border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))]",
              ].join(" ")}
            >
              <span className="text-3xl">📸</span>
              <p className="text-sm font-medium">
                Chọn ảnh hoặc kéo thả vào đây
              </p>
              <p className="text-xs text-[hsl(var(--muted-foreground))]">
                Hoặc bấm Ctrl+V để dán ảnh đã copy
              </p>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = "";
              }}
              className="hidden"
            />

            {error && (
              <p className="mt-3 rounded-md bg-red-50 p-2 text-xs text-red-700">
                {error}
              </p>
            )}
          </>
        )}
      </div>
    </div>
    </Portal>
  );
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Không đọc được file"));
    reader.readAsDataURL(file);
  });
}