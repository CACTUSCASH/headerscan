import type { Grade } from "@/lib/types";

const COLORS: Record<Grade, string> = {
  "A+": "bg-emerald-500 border-emerald-300",
  A: "bg-emerald-500 border-emerald-300",
  B: "bg-lime-500 border-lime-300",
  C: "bg-amber-500 border-amber-300",
  D: "bg-orange-500 border-orange-300",
  F: "bg-rose-600 border-rose-400",
};

export default function GradeBadge({ grade, score }: { grade: Grade; score: number }) {
  return (
    <div className="flex items-center gap-5">
      <div
        className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-2 text-4xl font-black text-white shadow-lg ${COLORS[grade]}`}
        aria-label={`Grade ${grade}`}
      >
        {grade}
      </div>
      <div>
        <div className="text-3xl font-bold text-white">{score}/100</div>
        <div className="text-sm text-slate-400">Security-headers score</div>
      </div>
    </div>
  );
}
