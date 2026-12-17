import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { BottomBar } from "@/components/ui/BottomBar";
import { ThemeProvider } from "@/components/ThemeProvider";

const inter = Inter({ subsets: ["latin", "vietnamese"] });

export const metadata: Metadata = {
  title: "Sổ Chi Tiêu",
  description: "Quản lý chi tiêu bằng lịch, tự động ghi từ ảnh chụp màn hình",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Sổ Chi Tiêu",
  },
  icons: {
    icon: [
      { url: "/icons/web-app-manifest-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/web-app-manifest-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/web-app-manifest-192x192.png", sizes: "192x192", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#173d72",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" suppressHydrationWarning>
      {/* ✅ Thêm pb-24 trực tiếp vào body để chừa chỗ cho BottomBar, bỏ thẻ div bọc ngoài */}
      <body className={`${inter.className} antialiased pb-24 selection:bg-emerald-200/80 selection:text-slate-900 dark:selection:bg-emerald-800 dark:selection:text-white`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          
          {/* Nội dung hiển thị trực tiếp, không bị bọc bởi div relative nữa */}
          {children}
          
          {/* BottomBar nằm ngoài, tự động fixed */}
          <BottomBar />
          
          <Toaster position="top-center" richColors closeButton />
        </ThemeProvider>
      </body>
    </html>
  );
}
