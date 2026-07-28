/**
 * Typed localStorage helpers scoped to the sidebar.
 *
 * Centralising storage key names and read/write helpers here prevents
 * key-string duplication and makes it trivial to swap the persistence
 * layer (e.g. to sessionStorage or a cookie) in the future.
 */

export const STORAGE_KEYS = {
  collapsed: "enterpriseConsole.sidebarCollapsed",
  expandedSections: "enterpriseConsole.expandedNavSections",
  favoriteRoutes: "enterpriseConsole.favoriteRoutes"
} as const;

/**
 * Safely reads a JSON-serialised string array from localStorage.
 * Returns an empty array on any error (missing key, quota exceeded, parse failure).
 */
export function readStoredArray(key: string): string[] {
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as string[]) : [];
  } catch {
    return [];
  }
}
