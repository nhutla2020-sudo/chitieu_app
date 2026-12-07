"use client";

import { useEffect, useRef, useState } from "react";

interface Options {
  onRefresh: () => Promise<void>;
  threshold?: number; // px kéo tối thiểu để trigger
}

export function usePullToRefresh({ onRefresh, threshold = 80 }: Options) {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const isPulling = useRef(false);

  useEffect(() => {
    function onTouchStart(e: TouchEvent) {
      // Chỉ kéo khi đang ở đầu trang
      if (window.scrollY > 0) return;
      startY.current = e.touches[0].clientY;
      isPulling.current = false;
    }

    function onTouchMove(e: TouchEvent) {
      if (startY.current === null) return;
      if (window.scrollY > 0) {
        startY.current = null;
        return;
      }

      const delta = e.touches[0].clientY - startY.current;

      if (delta > 0) {
        isPulling.current = true;
        // Giảm tốc độ kéo (chia 2) cho cảm giác "đàn hồi"
        const distance = Math.min(delta / 2, threshold * 1.5);
        setPullDistance(distance);
      }
    }

    async function onTouchEnd() {
      if (!isPulling.current) {
        startY.current = null;
        return;
      }

      if (pullDistance >= threshold) {
        setRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setRefreshing(false);
        }
      }

      setPullDistance(0);
      startY.current = null;
      isPulling.current = false;
    }

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);

    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [onRefresh, threshold, pullDistance]);

  return { pullDistance, refreshing, threshold };
}