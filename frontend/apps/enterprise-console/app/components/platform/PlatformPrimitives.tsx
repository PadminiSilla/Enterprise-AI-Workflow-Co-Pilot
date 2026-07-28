import type { ReactNode } from "react";
import clsx from "clsx";
import type { RiskLevel } from "../../types/platform";

// ─── Existing (preserved) ────────────────────────────────────────────────────

export function ProductSurface({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={clsx(
        "rounded-2xl border border-white/10 bg-zinc-950/70 shadow-sm shadow-black/20",
        className
      )}
    >
      {children}
    </section>
  );
}

export function SurfaceHeader({
  title,
  eyebrow,
  action
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
      <div>
        {eyebrow ? (
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-cyan-300">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="mt-0.5 text-base font-semibold text-white">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function MetricTile({
  label,
  value,
  detail
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-neutral-900/70 p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
      {detail ? <p className="mt-1 text-sm text-slate-400">{detail}</p> : null}
    </div>
  );
}

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  const tone = {
    low: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    medium: "border-amber-400/30 bg-amber-400/10 text-amber-200",
    high: "border-rose-400/35 bg-rose-400/10 text-rose-200",
    critical: "border-red-400/40 bg-red-500/15 text-red-100"
  }[risk];
  return (
    <span
      className={clsx(
        "inline-flex rounded-md border px-2 py-0.5 text-xs font-medium capitalize",
        tone
      )}
    >
      {risk}
    </span>
  );
}

export function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-black/20 p-6 text-center">
      <p className="font-medium text-white">{title}</p>
      <p className="mt-1 max-w-md text-sm text-slate-400">{detail}</p>
    </div>
  );
}

// ─── Phase 3 New Primitives ───────────────────────────────────────────────────

/** Lightweight SVG sparkline — no external charting library */
export function Sparkline({
  data,
  color = "#67e8f9",
  label
}: {
  data: number[];
  color?: string;
  label: string;
}) {
  if (!data.length) return null;
  const w = 80;
  const h = 28;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1 || 1)) * w;
      const y = h - ((v - min) / range) * h;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={label}
      className="shrink-0 overflow-visible"
    >
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.8"
      />
      {/* Area fill */}
      <polyline
        points={`0,${h} ${pts} ${w},${h}`}
        fill={color}
        opacity="0.08"
        strokeWidth="0"
      />
    </svg>
  );
}

/** Delta / trend badge — ↑ +2.3% or ↓ -1.1% */
export function TrendBadge({
  delta,
  inverse = false
}: {
  delta: number;
  inverse?: boolean;
}) {
  const isPositive = delta >= 0;
  // For metrics like error rate, positive delta is bad (inverse=true)
  const isGood = inverse ? !isPositive : isPositive;
  const colorClass = isGood
    ? "text-emerald-300 bg-emerald-300/10"
    : delta === 0
      ? "text-slate-400 bg-white/5"
      : "text-rose-300 bg-rose-300/10";
  const arrow = delta > 0 ? "↑" : delta < 0 ? "↓" : "→";
  const label = `${arrow} ${Math.abs(delta).toFixed(1)}%`;

  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
        colorClass
      )}
      aria-label={`Trend: ${label}`}
    >
      {label}
    </span>
  );
}

/** Animated status pulse dot */
export function StatusDot({
  status,
  label
}: {
  status: "online" | "healthy" | "degraded" | "offline" | "failed" | "running" | "idle" | "queued";
  label?: string;
}) {
  const cfg: Record<string, { color: string; pulse: boolean }> = {
    online: { color: "bg-emerald-400", pulse: true },
    healthy: { color: "bg-emerald-400", pulse: true },
    running: { color: "bg-cyan-400", pulse: true },
    degraded: { color: "bg-amber-400", pulse: true },
    queued: { color: "bg-amber-400", pulse: false },
    idle: { color: "bg-slate-500", pulse: false },
    offline: { color: "bg-rose-400", pulse: false },
    failed: { color: "bg-rose-400", pulse: false }
  };
  const { color, pulse } = cfg[status] ?? { color: "bg-slate-500", pulse: false };
  return (
    <span
      className="relative inline-flex h-2.5 w-2.5 shrink-0"
      aria-label={label ?? status}
      role="img"
    >
      {pulse ? (
        <span
          className={clsx(
            "absolute inline-flex h-full w-full rounded-full opacity-75",
            color
          )}
          style={{ animation: "ping 1.4s cubic-bezier(0,0,0.2,1) infinite" }}
        />
      ) : null}
      <span className={clsx("relative inline-flex h-2.5 w-2.5 rounded-full", color)} />
    </span>
  );
}

/** Severity badge for event/log levels */
export function SeverityBadge({
  severity
}: {
  severity: "debug" | "info" | "warn" | "error";
}) {
  const tone: Record<string, string> = {
    debug: "border-slate-500/30 bg-slate-500/10 text-slate-400",
    info: "border-sky-400/30 bg-sky-400/10 text-sky-300",
    warn: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    error: "border-rose-400/30 bg-rose-400/10 text-rose-300"
  };
  return (
    <span
      className={clsx(
        "inline-flex rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
        tone[severity] ?? tone.debug
      )}
    >
      {severity}
    </span>
  );
}

/** Status badge for execution/deployment status */
export function StatusBadge({
  status
}: {
  status: string;
}) {
  const tone: Record<string, string> = {
    running: "border-cyan-400/30 bg-cyan-400/10 text-cyan-300",
    succeeded: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    healthy: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    ready: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    queued: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    waiting: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    retrying: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    degraded: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    failed: "border-rose-400/30 bg-rose-400/10 text-rose-300",
    offline: "border-rose-400/30 bg-rose-400/10 text-rose-300",
    cancelled: "border-slate-500/30 bg-slate-500/10 text-slate-400",
    idle: "border-slate-500/30 bg-slate-500/10 text-slate-400"
  };
  return (
    <span
      className={clsx(
        "inline-flex rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
        tone[status] ?? "border-white/10 bg-white/5 text-slate-300"
      )}
    >
      {status}
    </span>
  );
}

/** Enterprise-quality empty state with icon, description, and actions */
export function EnterpriseEmptyState({
  icon: Icon,
  title,
  description,
  primaryAction,
  secondaryAction
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  primaryAction?: { label: string; onClick: () => void };
  secondaryAction?: { label: string; onClick: () => void };
}) {
  return (
    <div
      className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-black/20 p-8 text-center"
      role="status"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-400">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="text-base font-semibold text-white">{title}</p>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">{description}</p>
      {primaryAction || secondaryAction ? (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {primaryAction ? (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
            >
              {primaryAction.label}
            </button>
          ) : null}
          {secondaryAction ? (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
            >
              {secondaryAction.label}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** SVG arc gauge — 0..100, colored by value */
export function ArcGauge({ value, label }: { value: number; label: string }) {
  const r = 40;
  const cx = 50;
  const cy = 50;
  const startAngle = -220;
  const sweep = 260;
  const angle = startAngle + (value / 100) * sweep;

  function polar(deg: number, radius: number) {
    const rad = (deg * Math.PI) / 180;
    return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)] as [number, number];
  }

  function describeArc(start: number, end: number) {
    const [sx, sy] = polar(start, r);
    const [ex, ey] = polar(end, r);
    const large = end - start > 180 ? 1 : 0;
    return `M ${sx} ${sy} A ${r} ${r} 0 ${large} 1 ${ex} ${ey}`;
  }

  const trackColor = "rgba(255,255,255,0.07)";
  const fillColor =
    value >= 80 ? "#34d399" : value >= 60 ? "#fbbf24" : "#f87171";

  return (
    <div className="flex flex-col items-center" role="img" aria-label={`${label}: ${value}%`}>
      <svg viewBox="0 0 100 100" width={100} height={100}>
        <path
          d={describeArc(startAngle, startAngle + sweep)}
          fill="none"
          stroke={trackColor}
          strokeWidth="8"
          strokeLinecap="round"
        />
        {value > 0 && (
          <path
            d={describeArc(startAngle, angle)}
            fill="none"
            stroke={fillColor}
            strokeWidth="8"
            strokeLinecap="round"
          />
        )}
        <text
          x="50"
          y="53"
          textAnchor="middle"
          className="fill-white"
          style={{ fontSize: "18px", fontWeight: 600 }}
        >
          {value}
        </text>
        <text
          x="50"
          y="66"
          textAnchor="middle"
          className="fill-slate-500"
          style={{ fontSize: "8px" }}
        >
          / 100
        </text>
      </svg>
      <p className="mt-1 text-xs font-medium text-slate-400">{label}</p>
    </div>
  );
}

/** Multi-series SVG line chart with time labels */
export function MiniChart({
  series,
  labels,
  height = 80,
  title
}: {
  series: Array<{ name: string; data: number[]; color: string }>;
  labels?: string[];
  height?: number;
  title: string;
}) {
  const w = 400;
  const allValues = series.flatMap((s) => s.data);
  const max = Math.max(...allValues, 1);
  const min = Math.min(...allValues, 0);
  const range = max - min || 1;
  const len = series[0]?.data.length ?? 0;

  function pts(data: number[]) {
    return data
      .map((v, i) => {
        const x = (i / (len - 1 || 1)) * w;
        const y = height - ((v - min) / range) * (height - 8);
        return `${x},${y}`;
      })
      .join(" ");
  }

  return (
    <div role="img" aria-label={title} className="w-full">
      <svg
        viewBox={`0 0 ${w} ${height}`}
        preserveAspectRatio="none"
        className="h-full w-full"
        style={{ height }}
      >
        {series.map((s) => (
          <g key={s.name}>
            <polyline
              points={`0,${height} ${pts(s.data)} ${w},${height}`}
              fill={s.color}
              opacity="0.06"
              strokeWidth="0"
            />
            <polyline
              points={pts(s.data)}
              fill="none"
              stroke={s.color}
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
      </svg>
      {labels ? (
        <div className="mt-1 flex justify-between text-[9px] tabular-nums text-slate-600">
          {[labels[0], labels[Math.floor(labels.length / 2)], labels[labels.length - 1]].map(
            (l, i) => (
              <span key={i}>{l}</span>
            )
          )}
        </div>
      ) : null}
    </div>
  );
}

/** Filter bar — search + chip filters */
export function FilterBar({
  search,
  onSearch,
  filters,
  active,
  onFilter,
  placeholder = "Search…"
}: {
  search: string;
  onSearch: (v: string) => void;
  filters: string[];
  active: string;
  onFilter: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-5 py-3">
      <input
        type="search"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-8 w-56 rounded-lg border border-white/10 bg-black/30 px-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-cyan-400/50 focus:ring-1 focus:ring-cyan-400/30"
      />
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter options">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => onFilter(f)}
            aria-pressed={active === f}
            className={clsx(
              "rounded-lg border px-2.5 py-1 text-xs font-medium capitalize transition",
              active === f
                ? "border-cyan-400/40 bg-cyan-400/15 text-cyan-300"
                : "border-white/10 text-slate-400 hover:bg-white/10 hover:text-white"
            )}
          >
            {f}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Sortable table header cell */
export function SortableTh({
  label,
  field,
  activeField,
  direction,
  onSort
}: {
  label: string;
  field: string;
  activeField: string;
  direction: "asc" | "desc";
  onSort: (field: string) => void;
}) {
  const isActive = activeField === field;
  return (
    <th
      scope="col"
      className="cursor-pointer whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 hover:text-white"
      onClick={() => onSort(field)}
      aria-sort={isActive ? (direction === "asc" ? "ascending" : "descending") : "none"}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        <span className="text-[10px] text-slate-600" aria-hidden="true">
          {isActive ? (direction === "asc" ? "↑" : "↓") : "↕"}
        </span>
      </span>
    </th>
  );
}
