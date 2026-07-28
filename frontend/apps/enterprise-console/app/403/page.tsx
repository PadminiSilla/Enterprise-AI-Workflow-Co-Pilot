import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 text-slate-100">
      <section className="max-w-md rounded-lg border border-white/10 bg-neutral-950 p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-amber-300">403</p>
        <h1 className="mt-2 text-2xl font-semibold">Access restricted</h1>
        <p className="mt-2 text-sm text-slate-400">Your account is authenticated but does not have permission for this workspace or action.</p>
        <Link href="/dashboard" className="mt-5 inline-flex h-10 items-center rounded-lg bg-cyan-400 px-4 text-sm font-semibold text-slate-950">Return to dashboard</Link>
      </section>
    </main>
  );
}
