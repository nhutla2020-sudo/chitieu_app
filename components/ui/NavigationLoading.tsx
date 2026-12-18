"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { LoadingOverlay } from "@/components/ui/LoadingOverlay";

export function NavigationLoading() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(false);
  }, [pathname]);

  useEffect(() => {
    const showLoading = () => setLoading(true);
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;

      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin || destination.pathname === window.location.pathname) return;
      showLoading();
    };

    document.addEventListener("click", handleClick, true);
    window.addEventListener("beforeunload", showLoading);
    window.addEventListener("app:navigation-start", showLoading);

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("beforeunload", showLoading);
      window.removeEventListener("app:navigation-start", showLoading);
    };
  }, []);

  return loading ? <LoadingOverlay label="Đang tải trang..." /> : null;
}
