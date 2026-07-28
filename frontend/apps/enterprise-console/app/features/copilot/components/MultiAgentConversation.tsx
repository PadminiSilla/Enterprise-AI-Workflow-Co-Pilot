import { Bot } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import type { CopilotContext } from "../types";

export function MultiAgentConversation({ context }: { context: CopilotContext }) {
  return (
    <ProductSurface>
      <SurfaceHeader title="Multi-Agent Conversation" eyebrow="Specialist debate" action={<Bot className="h-5 w-5 text-cyan-300" />} />
      <div className="grid gap-3 p-4">
        {context.activeAgents.map((agent) => (
          <article key={agent.id} className="rounded-lg border border-white/10 bg-neutral-900 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-cyan-200">{agent.type}</p>
                <h3 className="font-semibold text-white">{agent.name}</h3>
              </div>
              <span className="rounded-md border border-white/10 px-2 py-1 text-xs text-slate-300">{agent.status}</span>
            </div>
            <p className="mt-3 text-sm text-slate-400">Position: route tasks matching {agent.capabilities.join(", ")} while keeping queue depth at {agent.queueDepth}.</p>
          </article>
        ))}
      </div>
    </ProductSurface>
  );
}
