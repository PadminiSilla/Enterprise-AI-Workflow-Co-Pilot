"use client";

import type { ReactNode } from "react";
import { useObservabilitySocket } from "../../hooks/useObservabilitySocket";

export function WebSocketProvider({ children }: { children: ReactNode }) {
  useObservabilitySocket();
  return children;
}
