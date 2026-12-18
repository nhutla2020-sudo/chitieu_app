"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  const topOffset = "calc(env(safe-area-inset-top, 0px) + 12px)";

  return (
    <SonnerToaster
      position="top-center"
      offset={{ top: topOffset }}
      mobileOffset={{ top: topOffset }}
      richColors
      closeButton
      toastOptions={{
        style: {
          background: "hsl(var(--card))",
          color: "hsl(var(--foreground))",
          border: "1px solid hsl(var(--border))",
        },
      }}
    />
  );
}
