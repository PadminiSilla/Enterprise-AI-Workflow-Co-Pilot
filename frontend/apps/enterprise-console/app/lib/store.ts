import { create } from "zustand";

export type NotificationMessage = {
  id: string;
  type?: "success" | "warning" | "error" | "ai-recommendation" | "system-event";
  title?: string;
  message: string;
  timestamp: string;
  read?: boolean;
};

type ConsoleState = {
  theme: "dark" | "light";
  notifications: NotificationMessage[];
  setTheme: (theme: "dark" | "light") => void;
  toggleTheme: () => void;
  addNotification: (notification: NotificationMessage) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
};

export const useAppStore = create<ConsoleState>((set) => ({
  theme: "dark",
  notifications: [
    { id: "global-note-1", type: "ai-recommendation", title: "AI recommendation", message: "Add a rollback approval before promoting Incident Response Automation.", timestamp: "10:49", read: false },
    { id: "global-note-2", type: "warning", title: "Governance review", message: "Marketplace publishing controls have one unresolved exception.", timestamp: "10:33", read: false },
    { id: "global-note-3", type: "success", title: "Runtime key rotated", message: "Runtime deploy key rotation completed successfully.", timestamp: "09:58", read: true }
  ],
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((state) => ({ theme: state.theme === "dark" ? "light" : "dark" })),
  addNotification: (notification) =>
    set((state) => ({
      notifications: [{ ...notification, read: notification.read ?? false }, ...state.notifications].slice(0, 12)
    })),
  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((notification) => notification.id === id ? { ...notification, read: true } : notification)
    })),
  markAllNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((notification) => ({ ...notification, read: true }))
    }))
}));
