import Link from "next/link";

export default function Home() {
  return (
    <main className="page-grid">
      <section className="rounded-2xl border border-white/10 bg-zinc-950/70 p-8 shadow-sm shadow-black/20">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">Enterprise AI</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">Workflow Operating Platform</h1>
        <p className="mt-3 max-w-2xl text-sm text-slate-400">
          Governed orchestration, copilot-assisted operations, semantic memory retrieval, and enterprise-grade visibility across workflow runtime and planning.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/dashboard" className="inline-flex h-11 items-center rounded-lg bg-cyan-400 px-4 text-sm font-semibold text-slate-950 hover:bg-cyan-300">
            Open dashboard
          </Link>
          <Link href="/copilot" className="inline-flex h-11 items-center rounded-lg border border-white/10 bg-neutral-900 px-4 text-sm font-semibold text-slate-100 hover:bg-white/10">
            Open AI Copilot
          </Link>
        </div>
      </section>
    </main>
  );
}
