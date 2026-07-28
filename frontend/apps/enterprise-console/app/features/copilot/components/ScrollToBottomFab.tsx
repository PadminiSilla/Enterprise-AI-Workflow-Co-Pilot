"use client";

import { ChevronDown } from "lucide-react";

/**
 * ScrollToBottomFab
 *
 * Floating action button that appears when the user has scrolled away from the
 * bottom of the conversation. Click scrolls back to the latest message.
 *
 * Single responsibility: jump-to-bottom affordance.
 */
export function ScrollToBottomFab({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute bottom-24 right-6 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-cyan-300/30 bg-zinc-900/90 text-cyan-300 shadow-lg shadow-black/40 backdrop-blur-sm transition hover:bg-cyan-300/10 hover:scale-105 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 animate-in fade-in slide-in-from-bottom-2 duration-200"
      aria-label="Jump to latest message"
      title="Jump to latest message"
    >
      <ChevronDown className="h-4 w-4" />
    </button>
  );
}
