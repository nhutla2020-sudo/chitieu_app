// Pipeline OCR: ảnh → text → lọc → parse → ParseResult
// Dùng tesseract.js chạy trong browser (Web Worker)

import { isBankTransaction } from "./filter";
import { parseTransaction, type ParseResult } from "./parser";

export interface OcrProgress {
  status: "loading" | "recognizing" | "parsing" | "done" | "error";
  percent: number;
  message: string;
}

export interface PipelineResult {
  ok: boolean;
  result?: ParseResult;
  rawText?: string;
  reason?: string;
}

/** Tiền xử lý ảnh: resize + grayscale + tăng contrast */
async function preprocessImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Không tạo được canvas context"));
        return;
      }

      const maxSize = 1600;
      let { width, height } = img;
      if (width > maxSize || height > maxSize) {
        const ratio = Math.min(maxSize / width, maxSize / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      canvas.width = width;
      canvas.height = height;

      ctx.drawImage(img, 0, 0, width, height);

      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
        const contrast = 1.3;
        const adjusted = Math.min(255, Math.max(0, (gray - 128) * contrast + 128));
        data[i] = adjusted;
        data[i + 1] = adjusted;
        data[i + 2] = adjusted;
      }
      ctx.putImageData(imageData, 0, 0);

      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("Không đọc được ảnh"));
    img.src = URL.createObjectURL(file);
  });
}

/**
 * OCR ảnh → text (dùng tesseract.js, chạy trong worker)
 * ✅ ĐÃ SỬA: xóa logger và tham số thứ hai "1"
 */
export async function runOcrFromImage(
  file: File,
  onProgress?: (p: OcrProgress) => void
): Promise<string> {
  onProgress?.({
    status: "loading",
    percent: 5,
    message: "Đang chuẩn bị ảnh…",
  });

  const preprocessed = await preprocessImage(file);

  const { createWorker } = await import("tesseract.js");

  onProgress?.({
    status: "loading",
    percent: 15,
    message: "Đang tải bộ nhận dạng tiếng Việt…",
  });

  // ✅ CHỈ CÒN DÒNG NÀY — không logger, không tham số 1
  const worker = await createWorker("vie+eng");

  try {
    onProgress?.({
      status: "recognizing",
      percent: 20,
      message: "Đang đọc ảnh…",
    });

    const { data } = await worker.recognize(preprocessed);

    onProgress?.({
      status: "done",
      percent: 100,
      message: "Đọc xong",
    });

    return data.text;
  } finally {
    await worker.terminate();
  }
}

/**
 * Xử lý text OCR (hoặc text từ Shortcuts) → ParseResult có kiểm tra
 */
export function processOcrText(text: string): PipelineResult {
  if (!text || text.trim().length < 10) {
    return { ok: false, reason: "Văn bản quá ngắn" };
  }

  if (!isBankTransaction(text)) {
    return {
      ok: false,
      reason: "Ảnh này không phải biến động số dư ngân hàng",
      rawText: text,
    };
  }

  const result = parseTransaction(text);
  return { ok: true, result, rawText: text };
}