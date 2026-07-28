"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "../components/AuthProvider";

export default function RegisterPage() {
  const { register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await register({ email, password, name, tenantId });
    } catch (err: any) {
      setError(err?.message || "Registration failed");
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 px-6 py-10 text-slate-100 sm:px-10">
      <div className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-slate-900/90 p-10 shadow-2xl shadow-slate-950/30 backdrop-blur">
        <div className="flex flex-col gap-6">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-sky-400">Enterprise AI Workflow</p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">Create an account</h1>
            <p className="mt-3 text-lg text-slate-400">Register a tenant-scoped account to manage projects and workflows.</p>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-4 rounded-3xl bg-slate-950/90 p-6 ring-1 ring-white/10">
            {error ? <div className="rounded-md bg-rose-950/60 p-3 text-sm text-rose-300">{error}</div> : null}
            <label className="grid gap-2 text-sm text-slate-400">
              Full name
              <input value={name} onChange={(e) => setName(e.target.value)} type="text" placeholder="Your name" className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-sky-400" />
            </label>
            <label className="grid gap-2 text-sm text-slate-400">
              Tenant ID
              <input value={tenantId} onChange={(e) => setTenantId(e.target.value)} type="text" placeholder="tenant-demo" className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-sky-400" />
            </label>
            <label className="grid gap-2 text-sm text-slate-400">
              Email address
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="you@tenant.com" className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-sky-400" />
            </label>
            <label className="grid gap-2 text-sm text-slate-400">
              Password
              <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Create password" className="rounded-2xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-sky-400" />
            </label>
            <button type="submit" className="rounded-2xl bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-400">Create account</button>
          </form>

          <div className="flex flex-col gap-3 rounded-3xl border border-slate-800 bg-slate-950/80 p-6 text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm">Already have an account?</p>
            <Link href="/login" className="text-sm font-semibold text-sky-400 hover:text-sky-300">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
