import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { BottomNav } from "@/components/layout/BottomNav";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";
import { Toaster } from "@/components/ui/Toaster";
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
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" suppressHydrationWarning>
      
      <body className={inter.className + " antialiased"}>
        <div className="min-h-screen pb-20">{children}</div>
        <BottomNav />
        <PwaRegister />
        <Toaster />
      </body>
    </html>
  );
}