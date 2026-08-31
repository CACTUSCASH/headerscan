"use client";

import { useState } from "react";
import type { ScanReport } from "@/lib/types";
import GradeBadge from "@/components/Grade";
import HeaderResult from "@/components/HeaderResult";

type Result = ScanReport & { url: string; status: number; scannedAt: string };

const EXAMPLES = ["github.com", "example.com", "mozilla.org"];

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<Result | null>(null);

  async function scan(target: string) {
    const value = target.trim();
    if (!value) return;
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch(`/api/scan?url=${encodeURIComponent(value)}`);
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "Something went wrong.");
      else setReport(data as Result);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <header className="mb-8">
        <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
          Header<span className="text-emerald-400">Scan</span>
        </h1>
        <p className="mt-2 text-slate-400">
          Grade any website&apos;s HTTP security headers against OWASP best practices — and get the exact fix for each gap.
        </p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          scan(url);
        }}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="example.com"
          className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white placeholder-slate-500 outline-none focus:border-emerald-500"
          autoComplete="off"
          spellCheck={false}
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
        >
          {loading ? "Scanning…" : "Scan"}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <span>Try:</span>
        {EXAMPLES.map((e) => (
          <button
            key={e}
            onClick={() => {
              setUrl(e);
              scan(e);
            }}
            className="rounded-full border border-slate-700 px-3 py-1 text-slate-300 hover:border-emerald-500 hover:text-emerald-400"
          >
            {e}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-8 rounded-xl border border-rose-500/40 bg-rose-500/5 p-4 text-rose-300">{error}</div>
      )}

      {report && (
        <section className="mt-10">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
            <GradeBadge grade={report.grade} score={report.score} />
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-400">
              <span>
                <span className="font-semibold text-emerald-400">{report.summary.passed}</span> passing
              </span>
              <span>
                <span className="font-semibold text-amber-400">{report.summary.warned}</span> weak
              </span>
              <span>
                <span className="font-semibold text-rose-400">{report.summary.failed}</span> missing
              </span>
              <span className="ml-auto truncate text-slate-500">
                {report.url} · HTTP {report.status}
              </span>
            </div>
          </div>

          {report.penalties.length > 0 && (
            <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
              <div className="text-sm font-semibold text-amber-300">Information disclosure</div>
              <ul className="mt-1 space-y-1 text-sm text-slate-300">
                {report.penalties.map((p) => (
                  <li key={p.id}>
                    <code className="font-mono text-amber-200">{p.header}</code> — {p.note} (−{p.points})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 space-y-3">
            {report.results.map((r) => (
              <HeaderResult key={r.id} result={r} />
            ))}
          </div>
        </section>
      )}

      <footer className="mt-16 border-t border-slate-800 pt-6 text-sm text-slate-500">
        Built with Next.js 15 · TypeScript · Tailwind. Grading engine is pure and unit-tested.{" "}
        <a className="text-emerald-400 hover:underline" href="https://github.com/CACTUSCASH/headerscan">
          Source on GitHub
        </a>
      </footer>
    </main>
  );
}
