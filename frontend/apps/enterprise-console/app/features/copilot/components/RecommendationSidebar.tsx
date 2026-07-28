import { Activity, Check, Lightbulb, ListRestart, X } from "lucide-react";
import clsx from "clsx";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import { aiRecommendations, priorityClass } from "../../../lib/phase3-operations";
import type { CopilotContext } from "../types";

export function RecommendationSidebar({ context }: { context: CopilotContext }) {
  const recommendations = aiRecommendations.length ? aiRecommendations : context.recommendations.map((recommendation) => ({
    id: recommendation.id,
    title: recommendation.title,
    priority: recommendation.severity,
    confidence: 80,
    businessImpact: recommendation.description,
    reasoning: "Recommendation generated from workflow runtime and planning context.",
    estimatedSavings: recommendation.expectedImpact.costDelta ? `$${Math.abs(recommendation.expectedImpact.costDelta).toLocaleString()}` : "Pending estimate",
    suggestedAction: "Stage recommendation for operator review."
  }));

  return (
    <ProductSurface>
      <SurfaceHeader title="AI Recommendations" eyebrow="Planning engine" action={<Lightbulb className="h-5 w-5 text-amber-300" />} />
      <div className="grid gap-3 p-4 xl:grid-cols-3">
        {recommendations.map((recommendation) => (
          <article key={recommendation.id} className="rounded-lg border border-white/10 bg-neutral-900/80 p-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold text-white">{recommendation.title}</h3>
              <span className={clsx("rounded-md border px-2 py-1 text-xs capitalize", priorityClass(recommendation.priority))}>{recommendation.priority}</span>
            </div>
            <dl className="mt-4 grid gap-3 text-sm">
              <div><dt className="text-slate-500">Confidence</dt><dd className="font-medium text-white">{recommendation.confidence}%</dd></div>
              <div><dt className="text-slate-500">Business Impact</dt><dd className="text-slate-300">{recommendation.businessImpact}</dd></div>
              <div><dt className="text-slate-500">AI Reasoning Summary</dt><dd className="text-slate-300">{recommendation.reasoning}</dd></div>
              <div><dt className="text-slate-500">Estimated Savings</dt><dd className="font-medium text-emerald-200">{recommendation.estimatedSavings}</dd></div>
              <div><dt className="text-slate-500">Suggested Action</dt><dd className="text-slate-300">{recommendation.suggestedAction}</dd></div>
            </dl>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                { label: "Approve", icon: Check },
                { label: "Assign", icon: ListRestart },
                { label: "Ignore", icon: X },
                { label: "View Trace", icon: Activity }
              ].map(({ label, icon: Icon }) => (
                <button key={label} type="button" className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-white/10 px-3 text-sm text-slate-100 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
    </ProductSurface>
  );
}
