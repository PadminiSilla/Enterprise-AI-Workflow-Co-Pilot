"use client";

/**
 * TypingIndicator
 *
 * Three animated dots with staggered animation-delay, communicating that the
 * AI is composing a response. Screen-reader accessible via aria-label.
 *
 * Single responsibility: visual "typing" affordance only.
 */
export function TypingIndicator() {
  return (
    <div
      role="status"
      aria-label="Operations Copilot is typing"
      className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-xs text-cyan-100"
    >
      <span className="flex items-center gap-[3px]" aria-hidden="true">
        <span
          className="h-1.5 w-1.5 rounded-full bg-cyan-300"
          style={{ animation: "copilot-dot-bounce 1.2s ease-in-out infinite", animationDelay: "0ms" }}
        />
        <span
          className="h-1.5 w-1.5 rounded-full bg-cyan-300"
          style={{ animation: "copilot-dot-bounce 1.2s ease-in-out infinite", animationDelay: "200ms" }}
        />
        <span
          className="h-1.5 w-1.5 rounded-full bg-cyan-300"
          style={{ animation: "copilot-dot-bounce 1.2s ease-in-out infinite", animationDelay: "400ms" }}
        />
      </span>
      <span className="text-cyan-200">Operations Copilot is typing</span>
    </div>
  );
}
