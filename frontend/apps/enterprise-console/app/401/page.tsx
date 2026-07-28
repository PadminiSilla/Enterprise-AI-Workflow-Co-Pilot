import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 text-slate-100">
      <section className="max-w-md rounded-lg border border-white/10 bg-neutral-950 p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-300">401</p>
        <h1 className="mt-2 text-2xl font-semibold">Authentication required</h1>
        <p className="mt-2 text-sm text-slate-400">Your session is missing or expired. Sign in to access the enterprise console.</p>
        <Link href="/login" className="mt-5 inline-flex h-10 items-center rounded-lg bg-cyan-400 px-4 text-sm font-semibold text-slate-950">Sign in</Link>
      </section>
    </main>
  );
}
