"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getBreadcrumbs } from "../lib/navigation";

export default function Breadcrumbs() {
  const pathname = usePathname();
  const breadcrumbs = getBreadcrumbs(pathname);

  return (
    <nav aria-label="Breadcrumb" className="border-b border-white/10 bg-neutral-950/80 px-6 py-3 text-sm text-slate-400 sm:px-4">
      <ol className="flex min-w-0 items-center gap-2">
        {breadcrumbs.map((crumb, index) => {
          const current = index === breadcrumbs.length - 1;
          return (
            <li key={`${crumb.href}:${crumb.label}`} className="flex min-w-0 items-center gap-2">
              {index > 0 && <ChevronRight className="h-4 w-4 shrink-0 text-slate-600" />}
              {current ? (
                <span className="truncate text-slate-200" aria-current="page">
                  {crumb.label}
                </span>
              ) : (
                <Link href={crumb.href} className="truncate transition hover:text-cyan-100">
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
