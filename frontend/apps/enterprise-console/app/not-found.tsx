import Link from "next/link";

export default function NotFound() {
  return (
    <div className="app-content">
      <div className="card-panel p-12 text-center">
        <h1 className="text-4xl font-semibold">Page not found</h1>
        <p className="mt-4 text-slate-400">The page you are looking for does not exist.</p>
        <Link href="/dashboard" className="inline-flex mt-8 rounded-full bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-400">
          Return to dashboard
        </Link>
      </div>
    </div>
  );
}
