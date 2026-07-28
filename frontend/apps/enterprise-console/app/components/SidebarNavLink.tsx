"use client";

import { type KeyboardEvent } from "react";
import Link from "next/link";
import clsx from "clsx";
import { type FlattenedNavItem } from "../lib/navigation";

type SidebarNavLinkProps = {
  item: FlattenedNavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  setRef: (node: HTMLAnchorElement | null) => void;
};

/**
 * Top-level nav link rendered in the sidebar (both for leaf sections and favorites).
 * Displays as icon-only when the sidebar is in collapsed mode.
 */
export function SidebarNavLink({
  item,
  active,
  collapsed,
  onNavigate,
  onKeyDown,
  setRef
}: SidebarNavLinkProps) {
  const Icon = item.icon;
  return (
    <Link
      ref={setRef}
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      title={collapsed ? item.label : undefined}
      onClick={onNavigate}
      onKeyDown={onKeyDown}
      className={clsx(
        "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition hover:bg-white/10 hover:text-white",
        collapsed ? "justify-center px-0" : "",
        active ? "bg-cyan-400/10 text-cyan-100 ring-1 ring-cyan-400/20" : "text-slate-200"
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}
