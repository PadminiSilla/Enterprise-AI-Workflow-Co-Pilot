"use client";

import { useEffect } from "react";
import { createPlatformSocket } from "../websocket/platform-socket";
import { useAppStore } from "../lib/store";

export function usePlatformSocket() {
  const addNotification = useAppStore((state) => state.addNotification);

  useEffect(() => {
    const socket = createPlatformSocket((event) => {
      addNotification({
        id: `${event.type}-${event.timestamp}`,
        message: event.type.replace(".", " "),
        timestamp: event.timestamp
      });
    });
    return () => socket?.close();
  }, [addNotification]);
}
