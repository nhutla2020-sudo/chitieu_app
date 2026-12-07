"use client";

import { useRef, useState } from "react";
import { Camera, Image as ImageIcon, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Portal } from "@/components/ui/Portal";

interface OcrUploaderProps {
  open: boolean;
  onClose: () => void;
  onResult: (result: any, imageBase64: string) => void;
}

export function OcrUploader({ open, onClose, onResult }: OcrUploaderProps) {
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn file ảnh");
      return;
    }

    setLoading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        
        // Giả lập delay OCR
        setTimeout(() => {
          setLoading(false);
          onClose(); 
        }, 1000);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      toast.error("Có lỗi xảy ra khi đọc ảnh");
      setLoading(false);
    }
  };

  return (
    <Portal>
      {/* ✅ Lớp nền tối (Overlay) - Bấm ra ngoài để đóng */}
      <div 
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        {/* ✅ Khung Form: Đảm bảo có màu nền đặc (bg-card) và viền (border) */}
        <div 
          className="w-full max-w-sm overflow-hidden rounded-2xl bg-[hsl(var(--card))] border border-[hsl(var(--border))] shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[hsl(var(--border))] p-4">
            <h2 className="text-base font-semibold text-[hsl(var(--foreground))]">
              Quét ảnh giao dịch
            </h2>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {/* Body */}
          <div className="p-5 flex flex-col items-center space-y-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-teal-50 dark:bg-teal-900/30">
              <Camera size={32} className="text-teal-600 dark:text-teal-400" />
            </div>
            
            <p className="text-center text-sm text-[hsl(var(--muted-foreground))]">
              Chụp hoặc chọn ảnh biến động số dư ngân hàng. App sẽ tự động đọc số tiền và ngày tháng.
            </p>

            <div className="flex w-full flex-col gap-2 pt-2">
              {/* Nút Mở Camera */}
              <button
                onClick={() => cameraInputRef.current?.click()}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-teal-700 disabled:opacity-50"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} />}
                {loading ? "Đang xử lý..." : "Mở Camera chụp"}
              </button>

              {/* Nút Chọn Từ Thư Viện */}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] px-4 py-3 text-sm font-medium text-[hsl(var(--foreground))] transition hover:bg-[hsl(var(--muted))] disabled:opacity-50"
              >
                <ImageIcon size={18} />
                Chọn từ thư viện
              </button>
            </div>
          </div>
        </div>

        {/* Input ẩn */}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          ref={cameraInputRef}
          onChange={handleFile}
          className="hidden"
        />
        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleFile}
          className="hidden"
        />
      </div>
    </Portal>
  );
}