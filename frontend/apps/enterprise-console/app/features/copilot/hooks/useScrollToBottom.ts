"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * useScrollToBottom
 *
 * Uses an IntersectionObserver on a sentinel element placed at the end of a
 * scrollable list to reliably track whether the user is at the bottom.
 * More accurate than `scrollHeight - scrollTop - clientHeight < threshold`
 * which can be brittle on fractional-pixel layouts.
 *
 * Returns:
 *  - scrollRef  — attach to the scrollable container
 *  - sentinelRef — attach to a zero-height div at the bottom of the list
 *  - isAtBottom — true when the sentinel is visible
 *  - scrollToBottom — imperative method to smooth-scroll to bottom via rAF
 */
export function useScrollToBottom() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const rafIdRef = useRef<number | null>(null);

  // IntersectionObserver watches the sentinel div
  useEffect(() => {
    const sentinel = sentinelRef.current;
    const container = scrollRef.current;
    if (!sentinel || !container) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsAtBottom(entry.isIntersecting);
      },
      {
        root: container,
        threshold: 0,
        rootMargin: "0px 0px 8px 0px"
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const scrollToBottom = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
    }
    rafIdRef.current = requestAnimationFrame(() => {
      sentinelRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      rafIdRef.current = null;
    });
  }, []);

  return { scrollRef, sentinelRef, isAtBottom, scrollToBottom };
}
