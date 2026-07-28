"use client";

import { ReactNode, useEffect } from "react";
import { useAppStore } from "../lib/store";

export function ThemeClientProvider({ children }: { children: ReactNode }) {
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("enterprise-theme");
    const initial = savedTheme === "light" || savedTheme === "dark" ? savedTheme : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(initial as "light" | "dark");
  }, [setTheme]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("enterprise-theme", theme);
  }, [theme]);

  return <>{children}</>;
}
