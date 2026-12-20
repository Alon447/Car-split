import { useRef, type TouchEvent } from "react";
import { useDirection } from "@/components/foundations/direction/direction";

const MIN_DISTANCE = 60; // px

/**
 * Swipe sideways to go to the next or previous week/month, as calendar apps do.
 * Only a mostly horizontal touch counts, so scrolling the page up and down is untouched.
 * Mirrored in right-to-left: in Hebrew, swiping right goes forward in time.
 * The ‹ › buttons stay as the single-tap alternative (WCAG 2.5.1).
 */
export function useSwipe(onStep: (dir: 1 | -1) => void) {
  const direction = useDirection();
  const start = useRef<{ x: number; y: number } | null>(null);
  return {
    onTouchStart: (e: TouchEvent) => {
      const t = e.touches[0];
      start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchEnd: (e: TouchEvent) => {
      const s = start.current;
      start.current = null;
      if (!s) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const forward = direction === "rtl" ? dx > 0 : dx < 0;
      onStep(forward ? 1 : -1);
    },
  };
}
