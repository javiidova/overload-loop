import type { Goal, Macros } from "@/types/domain";
import { fmt, percentOf } from "@/lib/macros";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";

const ROWS = [
  { key: "kcal", label: "Calorías", unit: "kcal", text: "text-amber-400", bar: "bg-amber-400" },
  { key: "protein_g", label: "Proteína", unit: "g", text: "text-indigo-400", bar: "bg-indigo-400" },
  { key: "carbs_g", label: "Carbos", unit: "g", text: "text-emerald-400", bar: "bg-emerald-400" },
] as const;

/** Resumen del día contra la meta. Solo muestra: recibe todo por props. */
export function MacroDashboard({ totals, goal }: { totals: Macros; goal: Goal | null }) {
  return (
    <Card>
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Metas del día</h2>
      <div className="grid grid-cols-3 gap-2 text-center">
        {ROWS.map((r) => {
          const current = totals[r.key];
          const target = goal?.[r.key] ?? 0;
          return (
            <div key={r.key} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <span className="block text-[11px] text-slate-400">{r.label}</span>
              <span className={`my-0.5 block text-lg font-black ${r.text}`}>{fmt(current)}</span>
              <span className="text-[10px] text-slate-500">
                / {fmt(target)} {r.unit}
              </span>
              <ProgressBar percent={percentOf(current, target)} colorClass={r.bar} label={r.label} />
            </div>
          );
        })}
      </div>
    </Card>
  );
}
