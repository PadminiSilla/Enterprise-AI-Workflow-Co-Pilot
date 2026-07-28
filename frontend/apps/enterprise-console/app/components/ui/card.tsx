import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = "" }: CardProps) {
  return <div className={`rounded-3xl border border-white/10 bg-slate-950/90 p-6 shadow-xl shadow-slate-950/20 ${className}`}>{children}</div>;
}
