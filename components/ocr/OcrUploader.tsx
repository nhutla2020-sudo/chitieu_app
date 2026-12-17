"use client";

import { useRef, useState } from "react";
import { Camera, Image as ImageIcon, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Portal } from "@/components/ui/Portal";
import {
  runOcrFromImage,
  processOcrText,
  type PipelineResult,
} from "@/lib/ocr/pipeline";

interface OcrUploaderProps {
  open: boolean;
  onClose: () => void;
  onResult: (result: PipelineResult, imageBase64: string) => void;
}

export function OcrUploader({ open, onClose, onResult }: OcrUploaderProps) {
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log("handleFile chạy, file:", e.target.files?.[0]?.name);
    const file = e.target.files?.[0];
    if (!file) {
      console.log("Không có file");
      return;
    }
    e.target.value = "";

    setLoading(true);
    toast.loading("Đang đọc ảnh...", { id: "ocr-toast" });

    try {
      console.log("Bắt đầu OCR...");
      const base64String = await fileToBase64(file);
      const text = await runOcrFromImage(file);
      console.log("OCR xong, text:", text);
      const result = processOcrText(text);

      if (!result.ok) {
        toast.error(result.reason || "Ảnh không hợp lệ", { id: "ocr-toast" });
        setLoading(false);
        return;
      }

      toast.success("Đã đọc xong!", { id: "ocr-toast" });
      setLoading(false);
      onResult(result, base64String);
      onClose();
    } catch (err) {
      console.error("Lỗi OCR:", err);
      toast.error("Không thể đọc ảnh này!", { id: "ocr-toast" });
      setLoading(false);
    }
  };

  return (
    <Portal>
      {/* Overlay chỉ đóng khi click ra ngoài vùng trắng */}
      <div
        className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        onClick={onClose}
      >
        <div
          className="w-full max-w-sm overflow-hidden rounded-t-[28px] border border-b-0 border-[hsl(var(--border))] bg-[hsl(var(--card))] text-[hsl(var(--foreground))] shadow-[0_-18px_60px_rgba(5,18,40,0.28)] sm:rounded-[28px] sm:border-b sm:shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-[hsl(var(--border))] p-4">
            <h2 className="text-base font-semibold text-[hsl(var(--foreground))]">
              Quét Bill Ngân hàng
            </h2>
            <button
              onClick={onClose}
              aria-label="Đóng"
              className="soft-press flex h-11 w-11 items-center justify-center rounded-full bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
            >
              <X size={18} />
            </button>
          </div>

          <div className="p-5 flex flex-col items-center space-y-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-[hsl(var(--accent))]">
              <Camera size={32} className="text-[hsl(var(--accent-foreground))]" />
            </div>

            <p className="text-center text-sm text-[hsl(var(--muted-foreground))]">
              Chỉ hỗ trợ đọc Bill biến động số dư ngân hàng.
            </p>

            <div className="flex w-full flex-col gap-2 pt-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  cameraInputRef.current?.click();
                }}
                disabled={loading}
                className="gradient-primary soft-press flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Camera size={18} />
                )}
                {loading ? "Đang xử lý..." : "Mở Camera chụp"}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                disabled={loading}
                className="soft-press flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-4 py-3 text-sm font-semibold text-[hsl(var(--foreground))] hover:bg-[hsl(var(--muted))] disabled:opacity-50"
              >
                <ImageIcon size={18} />
                Chọn từ thư viện
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ✅ Input file nằm NGOÀI overlay, không bị ảnh hưởng bởi onClick của overlay */}
      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={cameraInputRef}
        onChange={handleFile}
        onClick={(e) => e.stopPropagation()}
        className="hidden"
      />
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFile}
        onClick={(e) => e.stopPropagation()}
        className="hidden"
      />
    </Portal>
  );
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
