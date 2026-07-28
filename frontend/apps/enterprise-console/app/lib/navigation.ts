import type { LucideIcon } from "lucide-react";
import {
  ActivitySquare,
  BarChart3,
  Bot,
  BrainCircuit,
  Bug,
  Building2,
  Cable,
  Cloud,
  Code2,
  Cpu,
  CreditCard,
  Database,
  FileBarChart,
  GitBranch,
  Home,
  Layers,
  Lightbulb,
  PackagePlus,
  Radio,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Stamp,
  Users
} from "lucide-react";

export type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  roles?: string[];
  keywords?: string[];
  featureFlag?: string;
  demoOnly?: boolean;
  advanced?: boolean;
  breadcrumbParent?: string;
  dynamicPatterns?: RegExp[];
};

export type NavSection = {
  id: string;
  label: string;
  href?: string;
  icon: LucideIcon;
  roles?: string[];
  keywords?: string[];
  featureFlag?: string;
  demoOnly?: boolean;
  advanced?: boolean;
  children?: NavItem[];
};

export type RouteMeta = {
  href: string;
  label: string;
  sectionId: string;
  parentHref?: string;
  dynamicPattern?: RegExp;
};

export type CommandCenterEntry = {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  group: "Pages" | "Agents" | "Workflows" | "Assets" | "Projects" | "Commands" | "Settings";
  icon: LucideIcon;
  keywords?: string[];
};

export type FlattenedNavItem = NavItem & { sectionId: string };

export const navigationSections: NavSection[] = [
  {
    id: "home",
    label: "Home",
    href: "/dashboard",
    icon: Home,
    roles: ["Platform Administrator", "SRE", "Developer"],
    keywords: ["dashboard", "mission control", "overview"]
  },
  {
    id: "workspace",
    label: "Workspace",
    href: "/workspace",
    icon: Building2,
    roles: ["Platform Administrator", "SRE", "Developer"],
    children: [
      { id: "workspace-projects", label: "Projects", href: "/workspace/projects", icon: Layers, roles: ["Platform Administrator", "Developer"], keywords: ["projects"] },
      { id: "workspace-teams", label: "Teams", href: "/workspace/teams", icon: Users, roles: ["Platform Administrator"], keywords: ["members", "roles"] },
      { id: "workspace-workflows", label: "Workflows", href: "/workflows/studio", icon: GitBranch, roles: ["Platform Administrator", "Developer"], keywords: ["studio", "builder", "automation"] },
      { id: "workspace-assets", label: "Assets", href: "/diagrams", icon: Layers, roles: ["Platform Administrator", "Developer"], keywords: ["diagrams", "artifacts"] },
      { id: "workspace-collaboration", label: "Collaboration", href: "/collaboration", icon: Cable, roles: ["Platform Administrator", "Developer"], keywords: ["teams", "review"] },
      { id: "workspace-builder", label: "Workflow Builder", href: "/workflows/builder", icon: GitBranch, roles: ["Platform Administrator", "Developer"], keywords: ["builder"], advanced: true }
    ]
  },
  {
    id: "ai-copilot",
    label: "AI Copilot",
    href: "/copilot",
    icon: BrainCircuit,
    roles: ["Platform Administrator", "Developer"],
    children: [
      { id: "copilot-workspace", label: "Copilot Workspace", href: "/copilot", icon: BrainCircuit, keywords: ["ask ai", "chat"] },
      { id: "copilot-workflows", label: "Create Workflows", href: "/copilot/workflows", icon: GitBranch, keywords: ["generate", "workflow"] },
      { id: "copilot-agents", label: "Agents", href: "/agents", icon: Bot, roles: ["Platform Administrator", "Developer"], keywords: ["registry", "agent console"] },
      { id: "copilot-memory", label: "Memory", href: "/memory", icon: Search, keywords: ["semantic", "context", "copilot memory"] },
      { id: "copilot-recommendations", label: "Recommendations", href: "/copilot/recommendations", icon: Lightbulb, keywords: ["next actions"] },
      { id: "copilot-debug", label: "Debug", href: "/copilot/debug", icon: Bug, keywords: ["troubleshoot", "reasoning"] }
    ]
  },
  {
    id: "operations",
    label: "Operations",
    href: "/runtime",
    icon: ActivitySquare,
    roles: ["Platform Administrator", "SRE"],
    children: [
      { id: "operations-runtime", label: "Runtime", href: "/runtime", icon: ActivitySquare, roles: ["Platform Administrator", "SRE"], keywords: ["health", "services"] },
      { id: "operations-observability", label: "Observability", href: "/observability", icon: BarChart3, roles: ["Platform Administrator", "SRE"], keywords: ["metrics"] },
      { id: "operations-executions", label: "Executions", href: "/executions", icon: ActivitySquare, keywords: ["runs", "failures"], dynamicPatterns: [/^\/executions\/[^/]+/] },
      { id: "operations-events", label: "Events", href: "/events", icon: Radio, keywords: ["event stream"] },
      { id: "operations-traces", label: "Traces", href: "/traces", icon: Layers, keywords: ["spans"] }
    ]
  },
  {
    id: "marketplace",
    label: "Marketplace",
    href: "/marketplace",
    icon: ShoppingBag,
    roles: ["Platform Administrator", "Developer"],
    children: [
      { id: "marketplace-browse", label: "Browse", href: "/marketplace", icon: ShoppingBag, keywords: ["templates", "workflow market", "agent market"], dynamicPatterns: [/^\/marketplace\/templates\/[^/]+/] },
      { id: "marketplace-my-assets", label: "My Assets", href: "/marketplace/my-assets", icon: ShieldCheck, keywords: ["owned"] },
      { id: "marketplace-publish", label: "Publish", href: "/marketplace/publish", icon: PackagePlus, keywords: ["submit", "asset"] },
      { id: "marketplace-workflows", label: "Workflow Market", href: "/marketplace/workflows", icon: GitBranch, keywords: ["templates"], advanced: true },
      { id: "marketplace-agents", label: "Agent Market", href: "/marketplace/agents", icon: Bot, keywords: ["packages"], advanced: true }
    ]
  },
  {
    id: "analytics",
    label: "Analytics",
    href: "/analytics",
    icon: BarChart3,
    children: [
      { id: "analytics-overview", label: "Analytics", href: "/analytics", icon: BarChart3, keywords: ["adoption", "cost"] },
      { id: "analytics-runtime", label: "Runtime Analytics", href: "/analytics/runtime", icon: ActivitySquare, keywords: ["reliability"] },
      { id: "analytics-reports", label: "Reports", href: "/analytics/reports", icon: FileBarChart, keywords: ["exports", "leadership"] }
    ]
  },
  {
    id: "administration",
    label: "Administration",
    href: "/settings",
    icon: Settings,
    children: [
      { id: "administration-settings", label: "Settings", href: "/settings", icon: Settings, keywords: ["tenant", "workspace settings"] },
      { id: "administration-billing", label: "Billing", href: "/billing", icon: CreditCard, roles: ["Platform Administrator"], keywords: ["spend", "invoices"] },
      { id: "administration-audit", label: "Audit Logs", href: "/workspace/audit", icon: ActivitySquare, roles: ["Platform Administrator", "SRE"], keywords: ["compliance"] },
      { id: "administration-governance", label: "Governance", href: "/governance", icon: ShieldCheck, keywords: ["policy", "rbac", "approvals"] },
      { id: "administration-approvals", label: "Approvals", href: "/approvals", icon: Stamp, keywords: ["human review"], advanced: true },
      { id: "administration-workspace-settings", label: "Workspace Settings", href: "/workspace/settings", icon: Settings, roles: ["Platform Administrator"], keywords: ["workspace"] }
    ]
  },
  {
    id: "advanced",
    label: "Advanced",
    icon: Code2,
    advanced: true,
    children: [
      { id: "advanced-kubernetes", label: "Kubernetes", href: "/kubernetes", icon: Cloud, roles: ["Platform Administrator", "SRE"], advanced: true, keywords: ["cluster"] },
      { id: "advanced-event-bus", label: "Event Bus", href: "/event-bus", icon: Radio, roles: ["Platform Administrator", "SRE"], advanced: true, keywords: ["monitor"] },
      { id: "advanced-memory-graph", label: "Memory Graph", href: "/memory-graph", icon: Database, roles: ["Platform Administrator", "Developer"], advanced: true, keywords: ["graph explorer"] },
      { id: "advanced-integrations", label: "Integrations", href: "/integrations", icon: Cable, advanced: true, keywords: ["connectors"] },
      { id: "advanced-agent-console", label: "Agent Console", href: "/agents", icon: Bot, advanced: true, keywords: ["registry"] },
      { id: "advanced-live-agents", label: "Live Agents", href: "/agents/live", icon: Cpu, advanced: true, keywords: ["diagnostics"] },
      { id: "advanced-deployments", label: "Deployments", href: "/deployments", icon: Layers, roles: ["Platform Administrator", "SRE"], advanced: true, keywords: ["releases"] }
    ]
  },
  {
    id: "developer-demo",
    label: "Developer / Demo",
    icon: Sparkles,
    demoOnly: true,
    featureFlag: "NEXT_PUBLIC_SHOW_DEMO_NAV",
    children: [
      { id: "demo-executive", label: "Executive Demo", href: "/demo/executive", icon: Sparkles, demoOnly: true, keywords: ["demo"] },
      { id: "demo-golden-path", label: "Golden Path Demo", href: "/demo/golden-path", icon: ShieldCheck, demoOnly: true, keywords: ["demo"] }
    ]
  }
];

export const defaultFavoriteRoutes = ["/dashboard", "/workflows/studio", "/runtime", "/copilot"];

export function isFeatureEnabled(flag?: string) {
  if (!flag) return true;
  return process.env[flag] === "true";
}

export function hasRoleAccess(roles: string[] | undefined, userRoles: string[] | undefined) {
  if (!roles || !userRoles?.length) return true;
  return roles.some((role) => userRoles.includes(role));
}

export function filterNavigation(sections: NavSection[], userRoles: string[] | undefined, includeDemo = false) {
  return sections
    .filter((section) => hasRoleAccess(section.roles, userRoles))
    .filter((section) => isFeatureEnabled(section.featureFlag))
    .filter((section) => !section.demoOnly || includeDemo || isFeatureEnabled(section.featureFlag))
    .map((section) => ({
      ...section,
      children: section.children
        ?.filter((item) => hasRoleAccess(item.roles, userRoles))
        .filter((item) => isFeatureEnabled(item.featureFlag))
        .filter((item) => !item.demoOnly || includeDemo || isFeatureEnabled(item.featureFlag))
    }))
    .filter((section) => section.href || (section.children && section.children.length > 0));
}

export function flattenNavigation(sections: NavSection[] = navigationSections): FlattenedNavItem[] {
  return sections.flatMap((section) => {
    const landing: FlattenedNavItem[] = section.href
      ? [{ id: section.id, label: section.label, href: section.href, icon: section.icon, roles: section.roles, keywords: section.keywords, featureFlag: section.featureFlag, demoOnly: section.demoOnly, advanced: section.advanced, sectionId: section.id }]
      : [];
    const children = (section.children ?? []).map((item) => ({ ...item, sectionId: section.id }));
    return [...landing, ...children];
  });
}

export function isRouteActive(href: string, pathname: string) {
  if (href === "/dashboard") return pathname === "/" || pathname === "/dashboard";
  if (href === "/marketplace") return pathname === "/marketplace";
  if (href === "/copilot") return pathname === "/copilot";
  if (href === "/settings") return pathname === "/settings";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function findActiveNavItem(pathname: string, sections: NavSection[] = navigationSections) {
  const items = flattenNavigation(sections);
  return items.find((item) => item.dynamicPatterns?.some((pattern) => pattern.test(pathname))) ?? items.find((item) => isRouteActive(item.href, pathname));
}

export function findSectionForPath(pathname: string, sections: NavSection[] = navigationSections) {
  const active = findActiveNavItem(pathname, sections);
  return active?.sectionId;
}

export function getBreadcrumbs(pathname: string, sections: NavSection[] = navigationSections): Array<{ label: string; href: string }> {
  const section = sections.find((candidate) => candidate.id === findSectionForPath(pathname, sections));
  const active = findActiveNavItem(pathname, sections);
  if (!section || !active) return [{ label: "Home", href: "/dashboard" }];
  if (section.id === "home") return [{ label: "Home", href: "/dashboard" }];
  const crumbs = [{ label: section.label, href: section.href ?? active.href }];
  if (active.href !== section.href || active.label !== section.label) crumbs.push({ label: active.label, href: active.href });
  if (active.href !== pathname && pathname !== "/" && active.dynamicPatterns?.some((pattern) => pattern.test(pathname))) {
    crumbs.push({ label: pathname.split("/").filter(Boolean).at(-1) ?? active.label, href: pathname });
  }
  return crumbs;
}

export function buildPageCommandEntries(sections: NavSection[] = navigationSections): CommandCenterEntry[] {
  const seen = new Set<string>();
  return flattenNavigation(sections)
    .filter((item) => item.href && !item.demoOnly)
    .filter((item) => {
      const key = `${item.href}:${item.label}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((item) => ({
      id: `page-${item.id}`,
      title: item.label,
      subtitle: `Open ${item.sectionId === "home" ? "Home" : navigationSections.find((section) => section.id === item.sectionId)?.label ?? "platform"} page`,
      href: item.href,
      group: item.sectionId === "administration" ? "Settings" : "Pages",
      icon: item.icon,
      keywords: item.keywords
    }));
}
