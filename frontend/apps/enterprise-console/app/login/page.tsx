"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Github, Loader2, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "../components/AuthProvider";

const ssoProviders = ["Google", "Microsoft", "GitHub", "Okta", "Azure AD"] as const;

export default function LoginPage() {
  const { login, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const isValid = useMemo(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && password.length >= 8, [email, password]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    if (!isValid) {
      setError("Use a valid work email and a password with at least 8 characters.");
      return;
    }
    try {
      await login(email, password, remember);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed. Please try again.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950 dark:bg-slate-950 dark:text-white">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,0.95fr)_minmax(480px,1fr)]">
        <section className="hidden bg-slate-950 px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-300 text-slate-950">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">Enterprise AI Workflow Copilot</p>
              <p className="text-xs text-slate-400">Secure operating platform</p>
            </div>
          </div>
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">Governed AI access</p>
            <h1 className="mt-4 text-5xl font-semibold tracking-tight">Sign in to orchestrate work with your AI copilot.</h1>
            <p className="mt-5 text-base leading-7 text-slate-300">
              Protected sessions, tenant context, and SSO-ready identity controls keep workflow generation and runtime investigation aligned with enterprise policy.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm text-slate-300">
            {["Session expiration", "Tenant isolation", "WCAG AA controls"].map((item) => (
              <div key={item} className="rounded-lg border border-white/10 bg-white/5 p-3">{item}</div>
            ))}
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-8 sm:px-8">
          <div className="w-full max-w-md">
            <div className="mb-8 lg:hidden">
              <p className="text-sm font-semibold text-cyan-700 dark:text-cyan-300">Enterprise AI Workflow Copilot</p>
              <h1 className="mt-2 text-3xl font-semibold">Sign in securely</h1>
            </div>

            <form onSubmit={handleSubmit} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-neutral-950">
              <div>
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Welcome back</p>
                <h2 className="mt-1 text-2xl font-semibold">Continue to your console</h2>
              </div>

              {error ? (
                <div className="mt-5 flex gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-400/30 dark:bg-rose-950/30 dark:text-rose-200" role="alert">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </div>
              ) : null}

              {success ? (
                <div className="mt-5 flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-950/30 dark:text-emerald-200" role="status">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  Session created. Redirecting to dashboard.
                </div>
              ) : null}

              <div className="mt-5 grid gap-4">
                <label className="grid gap-2 text-sm font-medium">
                  Work email
                  <span className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      type="email"
                      autoComplete="email"
                      placeholder="you@company.com"
                      className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm outline-none transition focus:border-cyan-500 dark:border-white/10 dark:bg-zinc-950 dark:text-white"
                      required
                    />
                  </span>
                </label>

                <label className="grid gap-2 text-sm font-medium">
                  Password
                  <span className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Minimum 8 characters"
                      className="h-11 w-full rounded-lg border border-slate-300 bg-white px-10 text-sm outline-none transition focus:border-cyan-500 dark:border-white/10 dark:bg-zinc-950 dark:text-white"
                      required
                    />
                    <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10" aria-label={showPassword ? "Hide password" : "Show password"}>
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </span>
                </label>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-cyan-500" />
                  Remember me
                </label>
                <Link href="/forgot-password" className="font-medium text-cyan-700 hover:text-cyan-600 dark:text-cyan-300">Forgot password?</Link>
              </div>

              <button type="submit" disabled={loading} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-70">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {loading ? "Signing in" : "Sign in"}
              </button>

              <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
                <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
                Enterprise SSO
                <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {ssoProviders.map((provider) => (
                  <button key={provider} type="button" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10" aria-label={`${provider} SSO sign-in option`}>
                    {provider === "GitHub" ? <Github className="h-4 w-4" /> : <span className="h-2 w-2 rounded-full bg-cyan-400" />}
                    {provider}
                  </button>
                ))}
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
