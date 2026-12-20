import type { Goal, Macros } from "@/types/domain";
import { fmt, percentOf } from "@/lib/macros";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";

/**
 * Resumen del día contra la meta. La cifra principal (kcal) va grande con un
 * anillo de progreso; proteína, carbos y grasas como barras debajo.
 * Solo muestra: recibe todo por props.
 */
export function MacroDashboard({ totals, goal }: { totals: Macros; goal: Goal | null }) {
  const target = goal?.kcal ?? 0;
  const pct = percentOf(totals.kcal, target);
  const left = target - totals.kcal;
  const over = left < 0;

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-4">
        <Ring percent={pct} over={over} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Calorías</p>
          <p className="text-3xl font-bold tracking-tight text-white">
            {fmt(totals.kcal)}
            <span className="ml-1 text-sm font-medium text-slate-500">/ {fmt(target)}</span>
          </p>
          <p className={`text-xs font-medium ${over ? "text-rose-300" : "text-amber-300"}`}>
            {target === 0 ? "Sin meta" : over ? `${fmt(-left)} kcal por encima` : `Faltan ${fmt(left)} kcal`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <MacroBar label="Proteína" current={totals.protein_g} target={goal?.protein_g ?? 0} color="bg-indigo-400" />
        <MacroBar label="Carbos" current={totals.carbs_g} target={goal?.carbs_g ?? 0} color="bg-emerald-400" />
        <MacroBar label="Grasas" current={totals.fat_g} target={goal?.fat_g ?? 0} color="bg-amber-300" />
      </div>
    </Card>
  );
}

function MacroBar({ label, current, target, color }: { label: string; current: number; target: number; color: string }) {
  return (
    <div className="rounded-xl bg-white/[0.03] p-2.5">
      <span className="block text-[11px] text-slate-400">{label}</span>
      <span className="block text-sm font-semibold text-white">
        {fmt(current)}
        <span className="text-[11px] font-normal text-slate-500"> / {target > 0 ? `${fmt(target)} g` : "—"}</span>
      </span>
      <ProgressBar percent={percentOf(current, target)} colorClass={color} label={label} />
    </div>
  );
}

/** Anillo SVG: el trazo se "llena" con stroke-dasharray según el porcentaje. */
function Ring({ percent, over }: { percent: number; over: boolean }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-20 w-20 shrink-0">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r={r} fill="none" stroke="rgb(255 255 255 / 0.06)" strokeWidth="8" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke={over ? "#fda4af" : "#fbbf24"}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${(percent / 100) * c} ${c}`}
          className="transition-[stroke-dasharray] duration-500"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white">
        {Math.round(percent)}%
      </span>
    </div>
  );
}
