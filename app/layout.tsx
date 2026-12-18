import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { BottomBar } from "@/components/ui/BottomBar";
import { NavigationLoading } from "@/components/ui/NavigationLoading";
import { Toaster } from "@/components/ui/Toaster";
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
  themeColor: "#F0F5FA",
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
      <body className={`${inter.className} antialiased pb-24 selection:bg-[#F5C0AC]/70 selection:text-[#243B53] dark:selection:bg-[#F5C0AC]/30 dark:selection:text-white`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          
          {/* Nội dung hiển thị trực tiếp, không bị bọc bởi div relative nữa */}
          {children}

          <NavigationLoading />
          
          {/* BottomBar nằm ngoài, tự động fixed */}
          <BottomBar />
          
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
