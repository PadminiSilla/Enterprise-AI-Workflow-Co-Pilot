"use client";

import Link from "next/link";
import clsx from "clsx";
import { Star } from "lucide-react";
import { type NavItem } from "../lib/navigation";

type SidebarChildLinkProps = {
  item: NavItem;
  active: boolean;
  favorite: boolean;
  onFavorite: () => void;
  onNavigate?: () => void;
};

/**
 * Child link rendered inside an expanded nav section accordion.
 * Includes an inline favorites toggle button revealed on hover.
 */
export function SidebarChildLink({
  item,
  active,
  favorite,
  onFavorite,
  onNavigate
}: SidebarChildLinkProps) {
  const Icon = item.icon;
  return (
    <div className="group flex items-center gap-1">
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        className={clsx(
          "flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-2 text-sm transition hover:bg-white/10 hover:text-white",
          active ? "bg-cyan-400/10 text-cyan-100 ring-1 ring-cyan-400/20" : "text-slate-300"
        )}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="truncate">{item.label}</span>
      </Link>
      <button
        type="button"
        onClick={onFavorite}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 opacity-100 transition hover:bg-white/10 hover:text-cyan-200 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
        aria-label={favorite ? `Remove ${item.label} from favorites` : `Add ${item.label} to favorites`}
      >
        <Star className={clsx("h-4 w-4", favorite && "fill-cyan-200 text-cyan-200")} />
      </button>
    </div>
  );
}
