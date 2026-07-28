"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { requestLocalPasswordReset } from "../lib/auth-client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSent(false);
    try {
      await requestLocalPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send reset instructions.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-8 text-slate-950 dark:bg-slate-950 dark:text-white">
      <section className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-neutral-950">
        <Link href="/login" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-cyan-700 dark:text-slate-300 dark:hover:text-cyan-300">
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
        <h1 className="mt-6 text-2xl font-semibold">Reset your password</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Enter your work email and we will queue password reset instructions for your enterprise identity account.</p>

        {sent ? (
          <div className="mt-5 flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-950/30 dark:text-emerald-200" role="status">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            Reset instructions have been queued for this account.
          </div>
        ) : null}
        {error ? <p className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-400/30 dark:bg-rose-950/30 dark:text-rose-200" role="alert">{error}</p> : null}

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4">
          <label className="grid gap-2 text-sm font-medium">
            Work email
            <span className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm outline-none focus:border-cyan-500 dark:border-white/10 dark:bg-zinc-950 dark:text-white" placeholder="you@company.com" />
            </span>
          </label>
          <button type="submit" disabled={loading} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-cyan-500 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-70">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Send reset instructions
          </button>
        </form>
      </section>
    </main>
  );
}
