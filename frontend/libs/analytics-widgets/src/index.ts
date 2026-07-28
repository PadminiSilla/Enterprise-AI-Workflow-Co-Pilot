export type MetricCard = {
  label: string;
  value: string;
  trend: "up" | "flat" | "down";
};

export const defaultMetrics: MetricCard[] = [
  { label: "Automation savings", value: "42h", trend: "up" },
  { label: "Approval SLA", value: "91%", trend: "flat" },
  { label: "Grounded answers", value: "98%", trend: "up" }
];
