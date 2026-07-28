"use client";

import { MousePointer2, Users } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../components/platform/PlatformPrimitives";

const collaborators = [
  { id: "u1", name: "Maya", area: "Builder", color: "bg-cyan-300" },
  { id: "u2", name: "Ravi", area: "Governance", color: "bg-emerald-300" },
  { id: "u3", name: "Elena", area: "Replay", color: "bg-fuchsia-300" }
];

export function CollaborationPanel() {
  return (
    <ProductSurface>
      <SurfaceHeader title="Collaboration" eyebrow="Realtime presence" action={<Users className="h-5 w-5 text-cyan-300" />} />
      <div className="space-y-3 p-4">
        {collaborators.map((user) => (
          <div key={user.id} className="flex items-center justify-between rounded-lg border border-white/10 bg-neutral-900 p-3">
            <div className="flex items-center gap-3">
              <span className={`h-3 w-3 rounded-full ${user.color}`} />
              <div>
                <p className="text-sm font-medium text-white">{user.name}</p>
                <p className="text-xs text-slate-400">{user.area}</p>
              </div>
            </div>
            <MousePointer2 className="h-4 w-4 text-slate-400" />
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}
