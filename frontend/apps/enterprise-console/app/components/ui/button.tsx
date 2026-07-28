import { clsx } from "clsx";
import type { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
}

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center rounded-2xl px-4 py-3 text-sm font-semibold transition",
        variant === "primary" && "bg-sky-500 text-white hover:bg-sky-400",
        variant === "secondary" && "bg-slate-900 text-slate-100 hover:bg-slate-800",
        variant === "ghost" && "bg-transparent text-slate-200 hover:bg-slate-900/80",
        className
      )}
      {...props}
    />
  );
}
