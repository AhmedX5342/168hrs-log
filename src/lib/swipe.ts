import { useRef, type TouchEvent } from "react";

/** Gestures starting on these belong to the element, not to page navigation */
const OWN_GESTURE =
  "dialog, input, textarea, select, .recharts-wrapper, [data-no-swipe]";

function scrollsSideways(from: Element, until: Element) {
  for (let el: Element | null = from; el && el !== until; el = el.parentElement)
    if (
      el.scrollWidth > el.clientWidth &&
      /auto|scroll/.test(getComputedStyle(el).overflowX)
    )
      return true;
  return false;
}

/** Touch handlers that report a quick horizontal swipe: 1 for leftwards, -1 for rightwards. */
export function useSwipe(onSwipe: (step: 1 | -1) => void) {
  const origin = useRef<{ x: number; y: number; at: number } | null>(null);
  return {
    onTouchStart: (e: TouchEvent) => {
      const target = e.target as Element;
      const { clientX: x, clientY: y } = e.touches[0];
      origin.current =
        e.touches.length > 1 ||
        !e.currentTarget.contains(target) ||
        target.closest(OWN_GESTURE) ||
        scrollsSideways(target, e.currentTarget)
          ? null
          : { x, y, at: e.timeStamp };
    },
    onTouchEnd: (e: TouchEvent) => {
      const from = origin.current;
      origin.current = null;
      if (!from || e.timeStamp - from.at > 600) return;
      const dx = e.changedTouches[0].clientX - from.x;
      const dy = e.changedTouches[0].clientY - from.y;
      // Far enough, and clearly sideways, so scrolling the page never switches it
      if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy))
        onSwipe(dx < 0 ? 1 : -1);
    },
    onTouchCancel: () => {
      origin.current = null;
    },
  };
}
