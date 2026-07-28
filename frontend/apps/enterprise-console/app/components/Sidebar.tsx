"use client";

import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { ChevronDown, Menu, PanelLeftClose, PanelLeftOpen, ShieldCheck, X } from "lucide-react";
import { useAuth } from "./AuthProvider";
import {
  defaultFavoriteRoutes,
  filterNavigation,
  findSectionForPath,
  flattenNavigation,
  isRouteActive,
  navigationSections,
  type FlattenedNavItem,
  type NavSection
} from "../lib/navigation";
import { STORAGE_KEYS, readStoredArray } from "../lib/sidebarStorage";
import { SidebarNavLink } from "./SidebarNavLink";
import { SidebarChildLink } from "./SidebarChildLink";

type SidebarProps = {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

export default function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const firstDrawerControl = useRef<HTMLButtonElement>(null);
  const navControlRefs = useRef<Array<HTMLAnchorElement | HTMLButtonElement | null>>([]);
  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [expandedSections, setExpandedSections] = useState<string[]>(["workspace", "ai-copilot", "operations"]);
  const [favoriteRoutes, setFavoriteRoutes] = useState<string[]>(defaultFavoriteRoutes);

  const sections = useMemo(() => filterNavigation(navigationSections, user?.roles), [user?.roles]);
  const navItems = useMemo(() => flattenNavigation(sections), [sections]);
  const activeSectionId = findSectionForPath(pathname, sections);
  const favorites = favoriteRoutes
    .map((href) => navItems.find((item) => item.href === href))
    .filter((item): item is FlattenedNavItem => Boolean(item))
    .slice(0, 5);

  // Hydrate persisted state after mount to avoid SSR mismatch
  useEffect(() => {
    setMounted(true);
    setCollapsed(window.localStorage.getItem(STORAGE_KEYS.collapsed) === "true");
    const storedExpanded = readStoredArray(STORAGE_KEYS.expandedSections);
    if (storedExpanded.length) setExpandedSections(storedExpanded);
    const storedFavorites = readStoredArray(STORAGE_KEYS.favoriteRoutes);
    if (storedFavorites.length) setFavoriteRoutes(storedFavorites);
  }, []);

  // Auto-expand the section containing the current route
  useEffect(() => {
    if (!activeSectionId) return;
    setExpandedSections((current) => (current.includes(activeSectionId) ? current : [...current, activeSectionId]));
  }, [activeSectionId]);

  // Persist collapsed state
  useEffect(() => {
    if (!mounted) return;
    window.localStorage.setItem(STORAGE_KEYS.collapsed, String(collapsed));
  }, [collapsed, mounted]);

  // Persist expanded sections
  useEffect(() => {
    if (!mounted) return;
    window.localStorage.setItem(STORAGE_KEYS.expandedSections, JSON.stringify(expandedSections));
  }, [expandedSections, mounted]);

  // Persist favorites
  useEffect(() => {
    if (!mounted) return;
    window.localStorage.setItem(STORAGE_KEYS.favoriteRoutes, JSON.stringify(favoriteRoutes));
  }, [favoriteRoutes, mounted]);

  // Mobile drawer: focus trap entry + Escape key close
  useEffect(() => {
    if (!mobileOpen) return;
    firstDrawerControl.current?.focus();
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") onMobileClose?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onMobileClose]);

  function toggleSection(id: string) {
    setExpandedSections((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  }

  function toggleFavorite(href: string) {
    setFavoriteRoutes((current) => (current.includes(href) ? current.filter((value) => value !== href) : [href, ...current].slice(0, 12)));
  }

  function onNavKeyDown(event: KeyboardEvent<HTMLElement>, section?: NavSection) {
    const controls = navControlRefs.current.filter(Boolean);
    const currentIndex = controls.findIndex((node) => node === event.currentTarget);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const offset = event.key === "ArrowDown" ? 1 : -1;
      controls[(currentIndex + offset + controls.length) % controls.length]?.focus();
    }
    if (section && event.key === "ArrowRight" && !expandedSections.includes(section.id)) {
      event.preventDefault();
      toggleSection(section.id);
    }
    if (section && event.key === "ArrowLeft" && expandedSections.includes(section.id)) {
      event.preventDefault();
      toggleSection(section.id);
    }
  }

  const sidebarContent = (
    <aside
      className={clsx(
        "flex min-h-screen flex-col border-r border-white/10 bg-neutral-950 px-4 py-5 text-slate-300 transition-[width] duration-200 motion-reduce:transition-none",
        collapsed ? "w-[72px]" : "w-[280px]",
        mobileOpen && "w-[280px]"
      )}
      data-collapsed={collapsed && !mobileOpen ? "true" : "false"}
    >
      <div className={clsx("mb-6 flex items-center", collapsed && !mobileOpen ? "justify-center" : "justify-between gap-3")}>
        <Link href="/dashboard" className={clsx("flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-offset-4")} aria-label="Enterprise AI home">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/20">
            <ShieldCheck className="h-5 w-5" />
          </span>
          {(!collapsed || mobileOpen) && (
            <span className="min-w-0">
              <span className="block text-xs uppercase tracking-[0.24em] text-cyan-300">Enterprise AI</span>
              <span className="block truncate text-base font-semibold text-white">Operating Platform</span>
            </span>
          )}
        </Link>
        {mobileOpen ? (
          <button ref={firstDrawerControl} type="button" onClick={onMobileClose} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-200 transition hover:bg-white/10" aria-label="Close navigation menu">
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <nav aria-label="Primary navigation" className="space-y-3">
        {favorites.length ? (
          <div className="space-y-1">
            {(!collapsed || mobileOpen) && <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Favorites</p>}
            {favorites.map((item, index) => (
              <SidebarNavLink
                key={`favorite-${item.href}`}
                item={item}
                active={isRouteActive(item.href, pathname)}
                collapsed={collapsed && !mobileOpen}
                onNavigate={onMobileClose}
                onKeyDown={onNavKeyDown}
                setRef={(node) => {
                  navControlRefs.current[index] = node;
                }}
              />
            ))}
          </div>
        ) : null}

        <div className="space-y-1">
          {sections.map((section, sectionIndex) => {
            const controlIndex = favorites.length + sectionIndex;
            const isActiveParent = activeSectionId === section.id;
            const isExpanded = expandedSections.includes(section.id) || isActiveParent;

            // Leaf section (no children) — render as a plain nav link
            if (!section.children?.length && section.href) {
              const item: FlattenedNavItem = {
                id: section.id,
                label: section.label,
                href: section.href,
                icon: section.icon,
                roles: section.roles,
                keywords: section.keywords,
                featureFlag: section.featureFlag,
                demoOnly: section.demoOnly,
                advanced: section.advanced,
                sectionId: section.id
              };
              return (
                <SidebarNavLink
                  key={section.id}
                  item={item}
                  active={isRouteActive(section.href, pathname)}
                  collapsed={collapsed && !mobileOpen}
                  onNavigate={onMobileClose}
                  onKeyDown={onNavKeyDown}
                  setRef={(node) => {
                    navControlRefs.current[controlIndex] = node;
                  }}
                />
              );
            }

            // Section with children — accordion toggle button + child links
            const SectionIcon = section.icon;
            return (
              <div key={section.id} className="space-y-1">
                <button
                  ref={(node) => {
                    navControlRefs.current[controlIndex] = node;
                  }}
                  type="button"
                  aria-expanded={isExpanded}
                  aria-label={collapsed && !mobileOpen ? section.label : undefined}
                  title={collapsed && !mobileOpen ? section.label : undefined}
                  onClick={() => (collapsed && !mobileOpen && section.href ? undefined : toggleSection(section.id))}
                  onKeyDown={(event) => onNavKeyDown(event, section)}
                  className={clsx(
                    "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition hover:bg-white/10 hover:text-white",
                    collapsed && !mobileOpen ? "justify-center px-0" : "justify-between",
                    isActiveParent ? "bg-cyan-400/10 text-cyan-100 ring-1 ring-cyan-400/20" : "text-slate-200"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <SectionIcon className="h-4 w-4 shrink-0" />
                    {(!collapsed || mobileOpen) && <span className="truncate">{section.label}</span>}
                  </span>
                  {(!collapsed || mobileOpen) && <ChevronDown className={clsx("h-4 w-4 shrink-0 transition motion-reduce:transition-none", isExpanded && "rotate-180")} />}
                </button>

                {isExpanded && (!collapsed || mobileOpen) ? (
                  <div className="ml-3 space-y-1 border-l border-white/10 pl-3">
                    {(section.children ?? []).map((item) => (
                      <SidebarChildLink
                        key={`${item.href}:${item.label}`}
                        item={item}
                        active={isRouteActive(item.href, pathname) || item.dynamicPatterns?.some((pattern) => pattern.test(pathname)) === true}
                        favorite={favoriteRoutes.includes(item.href)}
                        onFavorite={() => toggleFavorite(item.href)}
                        onNavigate={onMobileClose}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </nav>

      <div className="mt-auto pt-5">
        {!mobileOpen && (
          <button type="button" onClick={() => setCollapsed((value) => !value)} className="mb-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-neutral-900 text-sm text-slate-200 transition hover:bg-white/10" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            {!collapsed && "Collapse"}
          </button>
        )}
        {(!collapsed || mobileOpen) && (
          <div className="rounded-lg border border-white/10 bg-neutral-900 p-4 text-sm text-slate-400">
            <p className="font-semibold text-slate-100">Realtime status</p>
            <p className="mt-2 text-sm leading-6 text-slate-400">Platform APIs, planning queues, and websocket updates are visible from this console.</p>
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block">{sidebarContent}</div>
      {mobileOpen ? (
        <div className="fixed inset-0 z-[900] lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <button type="button" className="absolute inset-0 cursor-default bg-slate-950/80 backdrop-blur-sm" aria-label="Close navigation menu" onClick={onMobileClose} />
          <div className="relative z-10 h-full max-w-[280px]">{sidebarContent}</div>
        </div>
      ) : null}
    </>
  );
}

export function MobileSidebarButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-900 text-slate-200 transition hover:bg-white/10 lg:hidden" aria-label="Open navigation menu">
      <Menu className="h-5 w-5" />
    </button>
  );
}
