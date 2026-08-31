import type { CheckResult } from "@/lib/types";

const STATUS = {
  pass: { icon: "✓", ring: "border-emerald-500/40 bg-emerald-500/5", chip: "bg-emerald-500/15 text-emerald-300", label: "Pass" },
  warn: { icon: "!", ring: "border-amber-500/40 bg-amber-500/5", chip: "bg-amber-500/15 text-amber-300", label: "Weak" },
  fail: { icon: "✕", ring: "border-rose-500/40 bg-rose-500/5", chip: "bg-rose-500/15 text-rose-300", label: "Missing" },
} as const;

export default function HeaderResult({ result }: { result: CheckResult }) {
  const s = STATUS[result.status];
  return (
    <div className={`rounded-xl border p-4 ${s.ring}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${s.chip}`}>{s.icon}</span>
          <code className="font-mono text-sm font-semibold text-slate-100">{result.header}</code>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-700/60 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-300">{result.severity}</span>
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${s.chip}`}>{s.label}</span>
        </div>
      </div>

      <p className="mt-2 text-sm text-slate-300">{result.note}</p>
      <p className="mt-1 text-xs text-slate-500">{result.description}</p>

      {result.value && (
        <pre className="mt-3 overflow-x-auto rounded-lg bg-black/40 px-3 py-2 text-xs text-slate-400">{result.value}</pre>
      )}

      {result.status !== "pass" && (
        <div className="mt-3">
          <div className="text-[11px] uppercase tracking-wide text-slate-500">Fix — send this header</div>
          <pre className="mt-1 overflow-x-auto rounded-lg border border-slate-700 bg-black/40 px-3 py-2 text-xs text-emerald-300">{result.fix}</pre>
        </div>
      )}
    </div>
  );
}
