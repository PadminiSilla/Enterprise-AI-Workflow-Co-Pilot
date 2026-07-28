import type { ReactNode } from "react";
import ConsoleShell from "../components/ConsoleShell";

export const metadata = {
  title: "Enterprise Console | Dashboard",
  description: "Enterprise AI Workflow Copilot console for projects, agents, analytics and intelligence"
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <ConsoleShell>{children}</ConsoleShell>;
}
